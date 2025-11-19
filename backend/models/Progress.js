const mongoose = require('mongoose');

const stageProgressSchema = new mongoose.Schema({
  stageId: mongoose.Schema.Types.ObjectId,
  completed: { type: Boolean, default: false },
  score: Number,
  attempts: { type: Number, default: 0 },
  completedAt: Date
});

const moduleProgressSchema = new mongoose.Schema({
  moduleId: mongoose.Schema.Types.ObjectId,
  completed: { type: Boolean, default: false },
  stages: [stageProgressSchema]
});

const progressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  enrolledAt: {
    type: Date,
    default: Date.now
  },
  modules: [moduleProgressSchema],
  completedModules: [{ type: Number }], // Array of completed module indices [0, 1, 2]
  currentModuleIndex: {
    type: Number,
    default: 0
  },
  currentStageIndex: {
    type: Number,
    default: 0
  },
  overallProgress: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  score: { type: Number, default: 0 }, // Final quiz score average
  completed: {
    type: Boolean,
    default: false
  },
  isCompleted: { type: Boolean, default: false }, // FRD naming convention
  completedAt: Date,
  totalScore: Number,
  certificateIssued: {
    type: Boolean,
    default: false
  },
  certificateId: {
    type: String,
    default: ''
  },
  lastAccessedAt: {
    type: Date,
    default: Date.now
  }
});

// Compound index for unique user-course combination
progressSchema.index({ userId: 1, courseId: 1 }, { unique: true });

module.exports = mongoose.model('Progress', progressSchema);
