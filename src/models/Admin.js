const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['superadmin', 'admin', 'viewer'],
    default: 'admin'
  },
  permissions: [{
    type: String,
    enum: [
      'create_election',
      'edit_election',
      'delete_election',
      'manage_candidates',
      'view_votes',
      'view_users',
      'publish_results',
      'view_reports'
    ]
  }],
  lastLogin: Date,
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  }
}, {
  timestamps: true
});

// Encrypt password - FIXED VERSION
adminSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Match password
adminSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Set default permissions based on role
adminSchema.methods.setPermissions = function() {
  const permissionsMap = {
    superadmin: [
      'create_election', 'edit_election', 'delete_election',
      'manage_candidates', 'view_votes', 'view_users',
      'publish_results', 'view_reports'
    ],
    admin: [
      'create_election', 'edit_election', 'manage_candidates',
      'view_votes', 'view_users', 'view_reports'
    ],
    viewer: [
      'view_votes', 'view_reports'
    ]
  };
  
  this.permissions = permissionsMap[this.role] || permissionsMap.viewer;
  return this.permissions;
};

module.exports = mongoose.model('Admin', adminSchema);