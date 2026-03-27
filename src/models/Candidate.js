const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add candidate name'],
    trim: true
  },
  party: {
    type: String,
    required: [true, 'Please add party affiliation'],
    trim: true
  },
  bio: {
    type: String,
    required: [true, 'Please add candidate bio'],
    maxlength: 1000
  },
  manifesto: {
    type: String,
    maxlength: 5000
  },
  electionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Election',
    required: true
  },
  voteCount: {
    type: Number,
    default: 0
  },
  imageUrl: {
    type: String,
    default: ''
  },
  order: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Ensure candidate is unique per election
candidateSchema.index({ electionId: 1, name: 1 }, { unique: true });
candidateSchema.index({ electionId: 1, voteCount: -1 });

module.exports = mongoose.model('Candidate', candidateSchema);