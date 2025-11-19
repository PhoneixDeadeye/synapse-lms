const express = require('express');
const Certificate = require('../models/Certificate');
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Generate certificate upon course completion
router.post('/:courseId/generate', authMiddleware, async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;

    // Check if course is completed
    const progress = await Progress.findOne({ userId, courseId });
    if (!progress || !progress.isCompleted) {
      return res.status(400).json({ error: 'Course not completed yet' });
    }

    // Check if certificate already exists
    let certificate = await Certificate.findOne({ userId, courseId });
    if (certificate) {
      return res.json({ certificate });
    }

    // Fetch user and course details
    const [user, course] = await Promise.all([
      User.findById(userId),
      Course.findById(courseId)
    ]);

    if (!user || !course) {
      return res.status(404).json({ error: 'User or course not found' });
    }

    // Generate unique certificate ID
    const certificateId = `CERT-${Date.now()}-${userId.toString().substring(0, 6).toUpperCase()}`;

    // Create certificate
    certificate = new Certificate({
      certificateId,
      userId,
      courseId,
      userName: user.name,
      courseTitle: course.title,
      completionDate: progress.completedAt || new Date(),
      finalScore: progress.score || 100
    });

    await certificate.save();

    // Update progress with certificate info
    progress.certificateId = certificateId;
    progress.certificateIssued = true;
    await progress.save();

    // Award XP and badge
    user.gamification.xp += 100;
    user.gamification.badges.push(`completed-${courseId}`);
    await user.save();

    res.json({ certificate });
  } catch (error) {
    console.error('Certificate generation error:', error);
    res.status(500).json({ error: 'Failed to generate certificate' });
  }
});

// Get certificate by ID
router.get('/:certificateId', async (req, res) => {
  try {
    const certificate = await Certificate.findOne({ 
      certificateId: req.params.certificateId 
    });

    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    res.json({ certificate });
  } catch (error) {
    console.error('Certificate fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch certificate' });
  }
});

// Get user's certificates
router.get('/user/all', authMiddleware, async (req, res) => {
  try {
    const certificates = await Certificate.find({ userId: req.user.userId })
      .sort({ issuedAt: -1 });

    res.json({ certificates });
  } catch (error) {
    console.error('Certificates fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch certificates' });
  }
});

module.exports = router;
