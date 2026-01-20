require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Initialize app
const app = express();

console.log(process.env.MONGO_URI);

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/items', require('./routes/itemRoutes'));

// Health check route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'LostLink API is running',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      items: '/api/items'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message:  'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message :  undefined
  });
});

// Start server
const PORT = process. env.PORT || 5000;
app.listen(PORT, () => {
  console.log('🚀 ================================');
  console.log(`✅ LostLink server running on port ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log('🚀 ================================');
});