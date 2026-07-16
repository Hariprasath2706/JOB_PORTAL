const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection } = require('./config/db');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const jobRoutes = require('./routes/jobs');
const skillRoutes = require('./routes/skills');
const applicationRoutes = require('./routes/applications');
const recommendationRoutes = require('./routes/recommendations');

const app = express();

/**
 * ✅ FIX 1: Proper CORS (IMPORTANT for Netlify frontend)
 */
app.use(cors({
  origin: '*', // allow all (or replace with your Netlify URL later)
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

/**
 * ✅ Body parsers
 */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/**
 * ✅ Request logger
 */
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
  next();
});

/**
 * ✅ FIX 2: Root route (VERY IMPORTANT for Render wake-up)
 */
app.get('/', (req, res) => {
  res.send('🚀 Job Recommendation API is running');
});

/**
 * ✅ Health check
 */
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

/**
 * ✅ Routes
 */
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/recommendations', recommendationRoutes);

/**
 * ✅ 404 handler
 */
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

/**
 * ✅ Global error handler
 */
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal server error'
  });
});

/**
 * ✅ FIX 3: Correct PORT logging for Render
 */
const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`🚀 Server running on PORT ${PORT}`);
  await testConnection();
});