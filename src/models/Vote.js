const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  electionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Election',
    required: true
  },
  candidateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  voterId: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  isVerified: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Ensure one vote per user per election
voteSchema.index({ electionId: 1, userId: 1 }, { unique: true });
voteSchema.index({ electionId: 1, candidateId: 1 });
voteSchema.index({ timestamp: -1 });

// Middleware to update candidate and election vote counts
voteSchema.post('save', async function(doc) {
  const Candidate = mongoose.model('Candidate');
  const Election = mongoose.model('Election');
  const User = mongoose.model('User');
  
  try {
    // Update candidate vote count
    await Candidate.findByIdAndUpdate(doc.candidateId, {
      $inc: { voteCount: 1 }
    });
    
    // Update election total votes
    const election = await Election.findByIdAndUpdate(doc.electionId, {
      $inc: { totalVotes: 1 }
    }, { new: true });
    
    // Update user's voted elections
    await User.findByIdAndUpdate(doc.userId, {
      $push: {
        votedElections: {
          electionId: doc.electionId,
          votedAt: doc.timestamp,
          candidateId: doc.candidateId
        }
      }
    });
    
  } catch (error) {
    console.error('Error updating vote counts:', error);
  }
});

module.exports = mongoose.model('Vote', voteSchema);