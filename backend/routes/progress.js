const express = require('express');
const Progress = require('../models/Progress');
const Course = require('../models/Course');
const { authMiddleware } = require('../middleware/auth');
const { evaluateAnswerWithAI } = require('../utils/aiService');

const router = express.Router();

// Get progress for a course
router.get('/:courseId', authMiddleware, async (req, res) => {
  try {
    const progress = await Progress.findOne({
      userId: req.user.userId,
      courseId: req.params.courseId
    });

    if (!progress) {
      return res.status(404).json({ error: 'Not enrolled in this course' });
    }

    res.json({ progress });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch progress' });
  }
});

// Complete a stage
router.post('/:courseId/complete-stage', authMiddleware, async (req, res) => {
  try {
    const { moduleIndex, stageIndex } = req.body;

    const progress = await Progress.findOne({
      userId: req.user.userId,
      courseId: req.params.courseId
    });

    if (!progress) {
      return res.status(404).json({ error: 'Not enrolled in this course' });
    }

    // Mark stage as completed
    if (progress.modules[moduleIndex] && progress.modules[moduleIndex].stages[stageIndex]) {
      progress.modules[moduleIndex].stages[stageIndex].completed = true;
      progress.modules[moduleIndex].stages[stageIndex].completedAt = new Date();

      // Check if all stages in module are completed
      const allStagesCompleted = progress.modules[moduleIndex].stages.every(s => s.completed);
      if (allStagesCompleted) {
        progress.modules[moduleIndex].completed = true;
      }

      // Update overall progress
      const totalStages = progress.modules.reduce((sum, m) => sum + m.stages.length, 0);
      const completedStages = progress.modules.reduce(
        (sum, m) => sum + m.stages.filter(s => s.completed).length, 
        0
      );
      progress.overallProgress = Math.round((completedStages / totalStages) * 100);

      // Check if course is completed
      const allModulesCompleted = progress.modules.every(m => m.completed);
      if (allModulesCompleted) {
        progress.completed = true;
        progress.completedAt = new Date();
      }

      await progress.save();
    }

    res.json({ 
      message: 'Stage completed',
      progress 
    });
  } catch (error) {
    console.error('Complete stage error:', error);
    res.status(500).json({ error: 'Failed to complete stage' });
  }
});

// Submit quiz answers
router.post('/:courseId/submit-quiz', authMiddleware, async (req, res) => {
  try {
    const { moduleIndex, stageIndex, answers } = req.body;

    const course = await Course.findById(req.params.courseId);
    const progress = await Progress.findOne({
      userId: req.user.userId,
      courseId: req.params.courseId
    });

    if (!course || !progress) {
      return res.status(404).json({ error: 'Course or enrollment not found' });
    }

    const stage = course.modules[moduleIndex].stages[stageIndex];
    
    if (stage.type !== 'quiz') {
      return res.status(400).json({ error: 'This stage is not a quiz' });
    }

    // Evaluate answers - FRD FR-06: Compare userAnswer vs correctAnswer (both are indices now)
    let correctCount = 0;
    const results = stage.quiz.map((question, idx) => {
      const userAnswer = answers[idx]; // User's selected index
      const isCorrect = userAnswer === question.correctAnswer; // Both are numbers (0-3)
      if (isCorrect) correctCount++;

      return {
        question: question.question,
        userAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation: question.explanation
      };
    });

    const score = Math.round((correctCount / stage.quiz.length) * 100);
    const passed = score >= 80; // FRD FR-06: Must score >80% to pass

    // Update progress
    if (progress.modules[moduleIndex] && progress.modules[moduleIndex].stages[stageIndex]) {
      progress.modules[moduleIndex].stages[stageIndex].score = score;
      progress.modules[moduleIndex].stages[stageIndex].attempts += 1;
      
      if (passed) {
        progress.modules[moduleIndex].stages[stageIndex].completed = true;
        progress.modules[moduleIndex].stages[stageIndex].completedAt = new Date();

        // Check if all stages completed
        const allStagesCompleted = progress.modules[moduleIndex].stages.every(s => s.completed);
        if (allStagesCompleted) {
          progress.modules[moduleIndex].completed = true;
        }

        // Update overall progress
        const totalStages = progress.modules.reduce((sum, m) => sum + m.stages.length, 0);
        const completedStages = progress.modules.reduce(
          (sum, m) => sum + m.stages.filter(s => s.completed).length, 
          0
        );
        progress.overallProgress = Math.round((completedStages / totalStages) * 100);

        // Check course completion and update completedModules array (FRD)
        const allModulesCompleted = progress.modules.every(m => m.completed);
        if (allModulesCompleted) {
          progress.completed = true;
          progress.isCompleted = true; // FRD naming
          progress.completedAt = new Date();
          
          // Calculate total score (FRD: score field)
          const allScores = progress.modules.flatMap(m => 
            m.stages.filter(s => s.score !== undefined).map(s => s.score)
          );
          progress.totalScore = allScores.length > 0
            ? Math.round(allScores.reduce((sum, s) => sum + s, 0) / allScores.length)
            : 0;
          progress.score = progress.totalScore; // FRD field
        }

        // Update completedModules array (FRD FR-05)
        progress.completedModules = progress.modules
          .map((m, idx) => m.completed ? idx : null)
          .filter(idx => idx !== null);
      }

      await progress.save();
    }

    res.json({
      score,
      passed,
      correctCount,
      totalQuestions: stage.quiz.length,
      results,
      progress
    });
  } catch (error) {
    console.error('Quiz submission error:', error);
    res.status(500).json({ error: 'Failed to submit quiz' });
  }
});

// Submit assignment (with AI evaluation)
router.post('/:courseId/submit-assignment', authMiddleware, async (req, res) => {
  try {
    const { moduleIndex, stageIndex, answer } = req.body;

    const course = await Course.findById(req.params.courseId);
    const progress = await Progress.findOne({
      userId: req.user.userId,
      courseId: req.params.courseId
    });

    if (!course || !progress) {
      return res.status(404).json({ error: 'Course or enrollment not found' });
    }

    const stage = course.modules[moduleIndex].stages[stageIndex];
    
    if (stage.type !== 'assignment') {
      return res.status(400).json({ error: 'This stage is not an assignment' });
    }

    // Use AI to evaluate the answer
    const evaluation = await evaluateAnswerWithAI(
      stage.assignmentDescription,
      answer
    );

    // Update progress
    if (progress.modules[moduleIndex] && progress.modules[moduleIndex].stages[stageIndex]) {
      progress.modules[moduleIndex].stages[stageIndex].score = evaluation.score;
      progress.modules[moduleIndex].stages[stageIndex].attempts += 1;
      
      if (evaluation.score >= 70) {
        progress.modules[moduleIndex].stages[stageIndex].completed = true;
        progress.modules[moduleIndex].stages[stageIndex].completedAt = new Date();

        // Update progress percentages
        const totalStages = progress.modules.reduce((sum, m) => sum + m.stages.length, 0);
        const completedStages = progress.modules.reduce(
          (sum, m) => sum + m.stages.filter(s => s.completed).length, 
          0
        );
        progress.overallProgress = Math.round((completedStages / totalStages) * 100);
      }

      await progress.save();
    }

    res.json({
      evaluation,
      progress
    });
  } catch (error) {
    console.error('Assignment submission error:', error);
    res.status(500).json({ error: 'Failed to submit assignment' });
  }
});

module.exports = router;
