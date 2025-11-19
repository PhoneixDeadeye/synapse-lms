const express = require('express');
const Course = require('../models/Course');
const Progress = require('../models/Progress');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const { generateCourseWithAI, evaluateAnswerWithAI } = require('../utils/aiService');

const router = express.Router();

// Generate course using AI
router.post('/generate-course', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { topic, difficulty, estimatedDuration } = req.body;

    if (!topic) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    console.log(`Generating course for topic: ${topic}`);

    // Call AI service to generate course
    const generatedCourse = await generateCourseWithAI(topic, difficulty);

    // Create course in database
    const course = new Course({
      ...generatedCourse,
      topic,
      difficulty: difficulty || 'beginner',
      estimatedDuration: estimatedDuration || '4-6 hours',
      createdBy: req.user.userId,
      isPublished: false
    });

    await course.save();

    res.status(201).json({
      message: 'Course generated successfully',
      course
    });
  } catch (error) {
    console.error('Course generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate course',
      details: error.message 
    });
  }
});

// Get all courses (admin view)
router.get('/courses', authMiddleware, adminOnly, async (req, res) => {
  try {
    const courses = await Course.find({ createdBy: req.user.userId })
      .sort({ createdAt: -1 });

    // Get enrollment count for each course
    const coursesWithStats = await Promise.all(
      courses.map(async (course) => {
        const enrollmentCount = await Progress.countDocuments({ courseId: course._id });
        const completionCount = await Progress.countDocuments({ 
          courseId: course._id, 
          completed: true 
        });
        
        return {
          ...course.toObject(),
          enrollmentCount,
          completionCount,
          completionRate: enrollmentCount > 0 ? (completionCount / enrollmentCount * 100).toFixed(1) : 0
        };
      })
    );

    res.json({ courses: coursesWithStats });
  } catch (error) {
    console.error('Error fetching admin courses:', error);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// Get single course (admin view)
router.get('/courses/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const course = await Course.findOne({ 
      _id: req.params.id, 
      createdBy: req.user.userId 
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json({ course });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch course' });
  }
});

// Update course
router.put('/courses/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const course = await Course.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.userId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json({ 
      message: 'Course updated successfully',
      course 
    });
  } catch (error) {
    console.error('Course update error:', error);
    res.status(500).json({ error: 'Failed to update course' });
  }
});

// Delete course
router.delete('/courses/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const course = await Course.findOneAndDelete({ 
      _id: req.params.id, 
      createdBy: req.user.userId 
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Delete all progress records for this course
    await Progress.deleteMany({ courseId: req.params.id });

    res.json({ message: 'Course deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete course' });
  }
});

// Publish/Unpublish course
router.patch('/courses/:id/publish', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { isPublished } = req.body;
    
    const course = await Course.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.userId },
      { isPublished },
      { new: true }
    );

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    res.json({ 
      message: `Course ${isPublished ? 'published' : 'unpublished'} successfully`,
      course 
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update course status' });
  }
});

// Reorder modules (Drag & Drop) - FRD FR-03
router.patch('/courses/:id/modules/reorder', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { moduleOrder } = req.body; // Array of module indices in new order

    const course = await Course.findOne({ 
      _id: req.params.id, 
      createdBy: req.user.userId 
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Reorder modules based on provided indices
    const reorderedModules = moduleOrder.map((index, newOrder) => ({
      ...course.modules[index].toObject(),
      order: newOrder
    }));

    course.modules = reorderedModules;
    await course.save();

    res.json({ 
      message: 'Modules reordered successfully',
      course 
    });
  } catch (error) {
    console.error('Reorder error:', error);
    res.status(500).json({ error: 'Failed to reorder modules' });
  }
});

// Get analytics for a course
router.get('/courses/:id/analytics', authMiddleware, adminOnly, async (req, res) => {
  try {
    const course = await Course.findOne({ 
      _id: req.params.id, 
      createdBy: req.user.userId 
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const progressRecords = await Progress.find({ courseId: req.params.id })
      .populate('userId', 'name email');

    const totalEnrolled = progressRecords.length;
    const completed = progressRecords.filter(p => p.completed).length;
    const inProgress = totalEnrolled - completed;
    
    const averageProgress = totalEnrolled > 0
      ? progressRecords.reduce((sum, p) => sum + p.overallProgress, 0) / totalEnrolled
      : 0;

    const averageScore = progressRecords
      .filter(p => p.totalScore !== undefined)
      .reduce((sum, p, idx, arr) => sum + p.totalScore / arr.length, 0);

    res.json({
      analytics: {
        totalEnrolled,
        completed,
        inProgress,
        completionRate: totalEnrolled > 0 ? (completed / totalEnrolled * 100).toFixed(1) : 0,
        averageProgress: averageProgress.toFixed(1),
        averageScore: averageScore.toFixed(1),
        students: progressRecords.map(p => ({
          name: p.userId.name,
          email: p.userId.email,
          progress: p.overallProgress,
          completed: p.completed,
          enrolledAt: p.enrolledAt
        }))
      }
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

module.exports = router;
