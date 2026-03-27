const mongoose = require('mongoose');

const electionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add an election title'],
    trim: true,
    maxlength: [200, 'Title cannot be more than 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Please add a description'],
    maxlength: [2000, 'Description cannot be more than 2000 characters']
  },
  startDate: {
    type: Date,
    required: [true, 'Please add a start date']
  },
  endDate: {
    type: Date,
    required: [true, 'Please add an end date'],
    validate: {
      validator: function(value) {
        return value > this.startDate;
      },
      message: 'End date must be after start date'
    }
  },
  status: {
    type: String,
    enum: ['draft', 'upcoming', 'active', 'completed', 'cancelled'],
    default: 'draft'
  },
  candidates: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Candidate'
  }],
  totalVotes: {
    type: Number,
    default: 0
  },
  totalRegisteredVoters: {
    type: Number,
    default: 0
  },
  voterTurnout: {
    type: Number,
    default: 0
  },
  resultsPublished: {
    type: Boolean,
    default: false
  },
  createdBy: {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true
    },
    adminName: String,
    adminEmail: String
  },
  settings: {
    allowResultsPreview: {
      type: Boolean,
      default: false
    },
    requireVerification: {
      type: Boolean,
      default: false
    }
  }
}, {
  timestamps: true
});

// Update status based on dates
electionSchema.pre('save', function(next) {
  const now = new Date();
  
  if (this.status === 'draft') {
    // Keep as draft until explicitly published
  } else if (this.startDate <= now && this.endDate >= now) {
    this.status = 'active';
  } else if (this.endDate < now) {
    this.status = 'completed';
  } else if (this.startDate > now) {
    this.status = 'upcoming';
  }
  
  // Calculate voter turnout when election is completed
  if (this.status === 'completed' && this.totalRegisteredVoters > 0) {
    this.voterTurnout = (this.totalVotes / this.totalRegisteredVoters) * 100;
  }
  
  next();
});

// Indexes
electionSchema.index({ status: 1, startDate: 1 });
electionSchema.index({ 'createdBy.adminId': 1 });

module.exports = mongoose.model('Election', electionSchema);