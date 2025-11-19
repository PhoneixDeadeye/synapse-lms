const express = require('express');
const Course = require('../models/Course');
const Progress = require('../models/Progress');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all published courses (candidate view)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find({ isPublished: true })
      .select('-modules.stages.quiz.correctAnswer') // Hide correct answers
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    // Check enrollment status for current user
    const coursesWithEnrollment = await Promise.all(
      courses.map(async (course) => {
        const progress = await Progress.findOne({
          userId: req.user.userId,
          courseId: course._id
        });

        return {
          ...course.toObject(),
          isEnrolled: !!progress,
          progress: progress ? progress.overallProgress : 0
        };
      })
    );

    res.json({ courses: coursesWithEnrollment });
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// Get single course details
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const course = await Course.findOne({ 
      _id: req.params.id, 
      isPublished: true 
    }).populate('createdBy', 'name');

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    // Get user's progress for this course
    const progress = await Progress.findOne({
      userId: req.user.userId,
      courseId: course._id
    });

    // Hide correct answers based on progress
    const courseData = course.toObject();
    if (progress) {
      courseData.modules = courseData.modules.map((module, mIdx) => ({
        ...module,
        stages: module.stages.map((stage, sIdx) => {
          // Only show quiz without answers if not yet completed
          const stageProgress = progress.modules[mIdx]?.stages[sIdx];
          if (stage.type === 'quiz' && !stageProgress?.completed) {
            return {
              ...stage,
              quiz: stage.quiz.map(q => ({
                question: q.question,
                options: q.options,
                _id: q._id
              }))
            };
          }
          return stage;
        })
      }));
    }

    res.json({ 
      course: courseData,
      progress: progress || null
    });
  } catch (error) {
    console.error('Error fetching course:', error);
    res.status(500).json({ error: 'Failed to fetch course' });
  }
});

// Enroll in course
router.post('/:id/enroll', authMiddleware, async (req, res) => {
  try {
    const course = await Course.findOne({ 
      _id: req.params.id, 
      isPublished: true 
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found or not published' });
    }

    // Check if already enrolled
    const existingProgress = await Progress.findOne({
      userId: req.user.userId,
      courseId: course._id
    });

    if (existingProgress) {
      return res.status(400).json({ error: 'Already enrolled in this course' });
    }

    // Create progress record
    const progress = new Progress({
      userId: req.user.userId,
      courseId: course._id,
      modules: course.modules.map(module => ({
        moduleId: module._id,
        completed: false,
        stages: module.stages.map(stage => ({
          stageId: stage._id,
          completed: false,
          attempts: 0
        }))
      }))
    });

    await progress.save();

    // Add to user's enrolled courses
    await User.findByIdAndUpdate(req.user.userId, {
      $push: { enrolledCourses: course._id }
    });

    // Add to course's enrolled students
    await Course.findByIdAndUpdate(course._id, {
      $push: { enrolledStudents: req.user.userId }
    });

    res.status(201).json({ 
      message: 'Enrolled successfully',
      progress 
    });
  } catch (error) {
    console.error('Enrollment error:', error);
    res.status(500).json({ error: 'Failed to enroll in course' });
  }
});

module.exports = router;
