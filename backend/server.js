require('dotenv').config({ path: '../.env' });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

// Import routes
const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const adminRoutes = require('./routes/admin');
const progressRoutes = require('./routes/progress');
const certificateRoutes = require('./routes/certificates');

const app = express();

// Middleware - Enhanced CORS configuration
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-course-builder')
  .then(() => console.log('✓ MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/certificates', certificateRoutes);

// Test endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Backend is reachable',
    timestamp: new Date().toISOString()
  });
});

// Health check endpoints
app.get('/', (req, res) => {
  res.json({
    message: 'AI-Powered Course Builder API - FRD v1.1',
    version: '1.1.0',
    stack: 'MERN + Gemini AI',
    status: 'running',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    endpoints: {
      auth: [
        'POST /api/auth/register',
        'POST /api/auth/login',
        'GET /api/auth/me'
      ],
      admin: [
        'POST /api/admin/generate-course',
        'GET /api/admin/courses',
        'GET /api/admin/courses/:id',
        'PUT /api/admin/courses/:id',
        'DELETE /api/admin/courses/:id',
        'PATCH /api/admin/courses/:id/publish',
        'PATCH /api/admin/courses/:id/modules/reorder',
        'GET /api/admin/courses/:id/analytics'
      ],
      courses: [
        'GET /api/courses',
        'GET /api/courses/:id',
        'POST /api/courses/:id/enroll'
      ],
      progress: [
        'GET /api/progress/:courseId',
        'POST /api/progress/:courseId/complete-stage',
        'POST /api/progress/:courseId/submit-quiz',
        'POST /api/progress/:courseId/submit-assignment'
      ]
    },
    features: {
      aiGeneration: 'Gemini 2.0 Flash (JSON Mode)',
      quizPassRate: '80%',
      sequentialLocking: true,
      roleBasedAuth: ['admin', 'candidate']
    }
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✓ Server running on port ${PORT}`);
  console.log(`✓ API available at http://localhost:${PORT}`);
});
