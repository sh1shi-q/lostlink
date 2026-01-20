const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  lostItem: {
    type:  mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true
  },
  foundItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required:  true
  },
  visualSimilarity: {
    type: Number,
    min: 0,
    max:  1,
    default: 0
  },
  matchingTags: [{
    type: String
  }],
  status:  {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  adminNotes: {
    type: String
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type:  Date
  }
}, {
  timestamps: true
});

// Index for faster queries
matchSchema.index({ status: 1 });
matchSchema.index({ lostItem: 1 });
matchSchema.index({ foundItem: 1 });

module.exports = mongoose.model('Match', matchSchema);