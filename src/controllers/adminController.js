const Admin = require('../models/Admin');
const User = require('../models/User');
const Election = require('../models/Election');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const { generateToken } = require('../middleware/auth');

// @desc    Register admin (superadmin only)
// @route   POST /api/admin/register
exports.registerAdmin = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    // Check if admin exists
    const adminExists = await Admin.findOne({ email });
    if (adminExists) {
      return res.status(400).json({
        success: false,
        error: 'Admin already exists with this email'
      });
    }
    
    // Create admin
    const admin = await Admin.create({
      name,
      email,
      password,
      role: role || 'admin',
      createdBy: req.admin?._id
    });
    
    // Set permissions based on role
    admin.setPermissions();
    await admin.save();
    
    const token = generateToken(admin._id, 'admin');
    
    res.status(201).json({
      success: true,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions,
        token
      }
    });
  } catch (error) {
    console.error('Admin registration error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Login admin
// @route   POST /api/admin/login
exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const admin = await Admin.findOne({ email, isActive: true }).select('+password');
    
    if (!admin) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }
    
    const isMatch = await admin.matchPassword(password);
    
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }
    
    admin.lastLogin = new Date();
    await admin.save();
    
    const token = generateToken(admin._id, 'admin');
    
    res.status(200).json({
      success: true,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions,
        token
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get admin dashboard stats
// @route   GET /api/admin/dashboard
exports.getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ isActive: true });
    const totalElections = await Election.countDocuments();
    const activeElections = await Election.countDocuments({ status: 'active' });
    const completedElections = await Election.countDocuments({ status: 'completed' });
    const totalVotes = await Vote.countDocuments();
    const totalCandidates = await Candidate.countDocuments({ isActive: true });
    
    // Get recent users
    const recentUsers = await User.find({ isActive: true })
      .sort('-createdAt')
      .limit(5)
      .select('name email voterId registrationDate');
    
    // Get recent elections
    const recentElections = await Election.find()
      .sort('-createdAt')
      .limit(5)
      .populate('createdBy.adminId', 'name email');
    
    // Get voter turnout statistics
    const electionsWithTurnout = await Election.find({
      status: 'completed',
      totalRegisteredVoters: { $gt: 0 }
    }).select('title totalRegisteredVoters totalVotes voterTurnout');
    
    res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalElections,
          activeElections,
          completedElections,
          totalVotes,
          totalCandidates
        },
        recentUsers,
        recentElections,
        voterTurnout: electionsWithTurnout
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Create election (admin only)
// @route   POST /api/admin/elections
exports.createElection = async (req, res) => {
  try {
    const { title, description, startDate, endDate, settings } = req.body;
    
    const election = await Election.create({
      title,
      description,
      startDate,
      endDate,
      createdBy: {
        adminId: req.admin._id,
        adminName: req.admin.name,
        adminEmail: req.admin.email
      },
      settings: settings || {}
    });
    
    res.status(201).json({
      success: true,
      message: `Election "${title}" created successfully`,
      data: election
    });
  } catch (error) {
    console.error('Create election error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Publish election (make it upcoming)
// @route   PUT /api/admin/elections/:id/publish
exports.publishElection = async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    if (election.candidates.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot publish election without candidates'
      });
    }
    
    election.status = 'upcoming';
    await election.save();
    
    res.status(200).json({
      success: true,
      message: `Election "${election.title}" published successfully`,
      data: election
    });
  } catch (error) {
    console.error('Publish election error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get all elections (admin view)
// @route   GET /api/admin/elections
exports.getAllElections = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    
    let query = {};
    if (status) query.status = status;
    
    const elections = await Election.find(query)
      .populate('candidates')
      .populate('createdBy.adminId', 'name email')
      .sort('-createdAt')
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Election.countDocuments(query);
    
    res.status(200).json({
      success: true,
      count: elections.length,
      total,
      pages: Math.ceil(total / limit),
      data: elections
    });
  } catch (error) {
    console.error('Get elections error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get single election details
// @route   GET /api/admin/elections/:id
exports.getElectionById = async (req, res) => {
  try {
    const election = await Election.findById(req.params.id)
      .populate('candidates')
      .populate('createdBy.adminId', 'name email');
    
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: election
    });
  } catch (error) {
    console.error('Get election error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Update election
// @route   PUT /api/admin/elections/:id
exports.updateElection = async (req, res) => {
  try {
    let election = await Election.findById(req.params.id);
    
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    if (election.status === 'active' || election.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: `Cannot modify an ${election.status} election`
      });
    }
    
    election = await Election.findByIdAndUpdate(
      req.params.id,
      { ...req.body, lastModifiedBy: { adminId: req.admin._id, timestamp: new Date() } },
      { new: true, runValidators: true }
    );
    
    res.status(200).json({
      success: true,
      message: 'Election updated successfully',
      data: election
    });
  } catch (error) {
    console.error('Update election error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Delete election
// @route   DELETE /api/admin/elections/:id
exports.deleteElection = async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    if (election.status === 'active' || election.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: `Cannot delete an ${election.status} election`
      });
    }
    
    await election.deleteOne();
    
    res.status(200).json({
      success: true,
      message: `Election "${election.title}" deleted successfully`,
      data: {}
    });
  } catch (error) {
    console.error('Delete election error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Add candidate to election
// @route   POST /api/admin/elections/:id/candidates
exports.addCandidate = async (req, res) => {
  try {
    const { name, party, bio, manifesto, imageUrl } = req.body;
    const electionId = req.params.id;
    
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    if (election.status === 'active' || election.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: `Cannot add candidates to an ${election.status} election`
      });
    }
    
    const candidate = await Candidate.create({
      name,
      party,
      bio,
      manifesto,
      imageUrl,
      electionId,
      order: election.candidates.length + 1
    });
    
    election.candidates.push(candidate._id);
    await election.save();
    
    res.status(201).json({
      success: true,
      message: `Candidate "${name}" added to election "${election.title}"`,
      data: candidate
    });
  } catch (error) {
    console.error('Add candidate error:', error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: 'A candidate with this name already exists in this election'
      });
    }
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get all candidates for election
// @route   GET /api/admin/elections/:id/candidates
exports.getCandidates = async (req, res) => {
  try {
    const candidates = await Candidate.find({
      electionId: req.params.id,
      isActive: true
    }).sort('order');
    
    res.status(200).json({
      success: true,
      count: candidates.length,
      data: candidates
    });
  } catch (error) {
    console.error('Get candidates error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Update candidate
// @route   PUT /api/admin/candidates/:id
exports.updateCandidate = async (req, res) => {
  try {
    let candidate = await Candidate.findById(req.params.id);
    
    if (!candidate) {
      return res.status(404).json({
        success: false,
        error: 'Candidate not found'
      });
    }
    
    const election = await Election.findById(candidate.electionId);
    if (election.status === 'active' || election.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: `Cannot update candidate in an ${election.status} election`
      });
    }
    
    candidate = await Candidate.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    
    res.status(200).json({
      success: true,
      message: 'Candidate updated successfully',
      data: candidate
    });
  } catch (error) {
    console.error('Update candidate error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Delete candidate
// @route   DELETE /api/admin/candidates/:id
exports.deleteCandidate = async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id);
    
    if (!candidate) {
      return res.status(404).json({
        success: false,
        error: 'Candidate not found'
      });
    }
    
    const election = await Election.findById(candidate.electionId);
    if (election.status === 'active' || election.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: `Cannot delete candidate from an ${election.status} election`
      });
    }
    
    // Soft delete
    candidate.isActive = false;
    await candidate.save();
    
    res.status(200).json({
      success: true,
      message: `Candidate "${candidate.name}" removed from election`,
      data: {}
    });
  } catch (error) {
    console.error('Delete candidate error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get election votes (admin only)
// @route   GET /api/admin/elections/:id/votes
exports.getElectionVotes = async (req, res) => {
  try {
    const votes = await Vote.find({ electionId: req.params.id })
      .populate('userId', 'name email voterId')
      .populate('candidateId', 'name party')
      .sort('-timestamp');
    
    res.status(200).json({
      success: true,
      count: votes.length,
      data: votes
    });
  } catch (error) {
    console.error('Get election votes error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get election results (admin view)
// @route   GET /api/admin/elections/:id/results
exports.getElectionResults = async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    const candidates = await Candidate.find({
      electionId: election._id,
      isActive: true
    }).sort('-voteCount');
    
    const totalVotes = election.totalVotes;
    const totalUsers = await User.countDocuments();
    
    const results = {
      election: {
        id: election._id,
        title: election.title,
        status: election.status,
        startDate: election.startDate,
        endDate: election.endDate,
        totalVotes,
        totalRegisteredVoters: election.totalRegisteredVoters,
        voterTurnout: election.voterTurnout
      },
      candidates: candidates.map(candidate => ({
        id: candidate._id,
        name: candidate.name,
        party: candidate.party,
        bio: candidate.bio,
        voteCount: candidate.voteCount,
        percentage: totalVotes > 0 
          ? ((candidate.voteCount / totalVotes) * 100).toFixed(2)
          : 0
      })),
      statistics: {
        totalUsers,
        participationRate: totalUsers > 0 
          ? ((totalVotes / totalUsers) * 100).toFixed(2)
          : 0
      }
    };
    
    res.status(200).json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('Get election results error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Publish election results to users
// @route   POST /api/admin/elections/:id/publish-results
exports.publishResults = async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    if (election.status !== 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Results can only be published for completed elections'
      });
    }
    
    election.resultsPublished = true;
    await election.save();
    
    res.status(200).json({
      success: true,
      message: `Results for "${election.title}" published successfully`,
      data: election
    });
  } catch (error) {
    console.error('Publish results error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get all users (admin)
// @route   GET /api/admin/users
exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const users = await User.find({ isActive: true })
      .select('-password')
      .sort('-registrationDate')
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await User.countDocuments({ isActive: true });
    
    res.status(200).json({
      success: true,
      count: users.length,
      total,
      pages: Math.ceil(total / limit),
      data: users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get user details (admin)
// @route   GET /api/admin/users/:id
exports.getUserDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('votedElections.electionId', 'title status')
      .populate('votedElections.candidateId', 'name party');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user details error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};