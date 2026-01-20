const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a title'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Please provide a description'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Please provide a category'],
    enum: ['electronics', 'accessories', 'documents', 'keys', 'bags', 'clothing', 'other']
  },
  type: {
    type: String,
    required: [true, 'Please specify type'],
    enum: ['lost', 'found']
  },
  location: {
    type: String,
    required: [true, 'Please provide a location']
  },
  date: {
    type: Date,
    default: Date.now
  },
  imageUrl: {
    type: String,
    required: [true, 'Please provide an image']
  },
  imagePublicId: {
    type: String
  },
  imageTags: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['active', 'matched', 'claimed', 'closed'],
    default: 'active'
  },
  user: {
    type: mongoose. Schema.Types.ObjectId,
    ref: 'User',
    required:  true
  }
}, {
  timestamps: true
});

// Index for faster searches
itemSchema.index({ type: 1, status: 1, category: 1 });
itemSchema.index({ imageTags: 1 });

module.exports = mongoose.model('Item', itemSchema);