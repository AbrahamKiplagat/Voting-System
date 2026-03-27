const User = require('../models/User');
const Election = require('../models/Election');
const Vote = require('../models/Vote');
const { generateToken } = require('../middleware/auth');

// @desc    Register user
// @route   POST /api/users/register
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    
    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        error: 'User already exists with this email'
      });
    }
    
    // Create user
    const user = await User.create({
      name,
      email,
      password
    });
    
    // Generate unique voter ID
    user.generateVoterId();
    await user.save();
    
    // Generate token
    const token = generateToken(user._id, 'user');
    
    res.status(201).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        voterId: user.voterId,
        token
      }
    });
  } catch (error) {
    console.error('User registration error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Login user
// @route   POST /api/users/login
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Check for user
    const user = await User.findOne({ email }).select('+password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }
    
    // Check password
    const isMatch = await user.matchPassword(password);
    
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }
    
    // Update last login
    user.lastLogin = new Date();
    await user.save();
    
    // Generate token
    const token = generateToken(user._id, 'user');
    
    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        voterId: user.voterId,
        token
      }
    });
  } catch (error) {
    console.error('User login error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get user profile
// @route   GET /api/users/profile
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('votedElections.electionId', 'title status')
      .select('-password');
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get active elections for user
// @route   GET /api/users/elections/active
exports.getActiveElections = async (req, res) => {
  try {
    const now = new Date();
    
    const elections = await Election.find({
      status: 'active',
      startDate: { $lte: now },
      endDate: { $gte: now }
    }).populate('candidates', 'name party bio imageUrl');
    
    // Check which elections user has already voted in
    const userVotes = await Vote.find({
      userId: req.user._id,
      electionId: { $in: elections.map(e => e._id) }
    });
    
    const votedElectionIds = userVotes.map(v => v.electionId.toString());
    
    const electionsWithStatus = elections.map(election => ({
      ...election.toObject(),
      hasVoted: votedElectionIds.includes(election._id.toString())
    }));
    
    res.status(200).json({
      success: true,
      count: electionsWithStatus.length,
      data: electionsWithStatus
    });
  } catch (error) {
    console.error('Get active elections error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get completed elections with results (only after voting ends)
// @route   GET /api/users/elections/completed
exports.getCompletedElections = async (req, res) => {
  try {
    const elections = await Election.find({
      status: 'completed',
      resultsPublished: true
    }).sort('-endDate');
    
    // Get results for each election
    const electionsWithResults = await Promise.all(
      elections.map(async (election) => {
        const candidates = await Candidate.find({
          electionId: election._id,
          isActive: true
        }).sort('-voteCount');
        
        const totalVotes = election.totalVotes;
        
        return {
          ...election.toObject(),
          results: {
            totalVotes,
            voterTurnout: election.voterTurnout,
            candidates: candidates.map(c => ({
              id: c._id,
              name: c.name,
              party: c.party,
              voteCount: c.voteCount,
              percentage: totalVotes > 0 
                ? ((c.voteCount / totalVotes) * 100).toFixed(2)
                : 0
            }))
          }
        };
      })
    );
    
    res.status(200).json({
      success: true,
      count: electionsWithResults.length,
      data: electionsWithResults
    });
  } catch (error) {
    console.error('Get completed elections error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Cast vote
// @route   POST /api/users/vote
exports.castVote = async (req, res) => {
  try {
    const { electionId, candidateId } = req.body;
    
    // Check if election exists and is active
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    if (election.status !== 'active') {
      return res.status(400).json({
        success: false,
        error: `Election is not active. Current status: ${election.status}`
      });
    }
    
    // Check if user already voted
    const existingVote = await Vote.findOne({
      electionId,
      userId: req.user._id
    });
    
    if (existingVote) {
      return res.status(400).json({
        success: false,
        error: 'You have already voted in this election'
      });
    }
    
    // Check if candidate exists and is active
    const candidate = await Candidate.findOne({
      _id: candidateId,
      electionId,
      isActive: true
    });
    
    if (!candidate) {
      return res.status(404).json({
        success: false,
        error: 'Candidate not found'
      });
    }
    
    // Cast vote
    const vote = await Vote.create({
      electionId,
      candidateId,
      userId: req.user._id,
      voterId: req.user.voterId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });
    
    res.status(201).json({
      success: true,
      message: 'Vote cast successfully',
      data: {
        voteId: vote._id,
        electionId: vote.electionId,
        timestamp: vote.timestamp
      }
    });
  } catch (error) {
    console.error('Cast vote error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get user's voting history
// @route   GET /api/users/voting-history
exports.getVotingHistory = async (req, res) => {
  try {
    const votes = await Vote.find({ userId: req.user._id })
      .populate('electionId', 'title status endDate')
      .populate('candidateId', 'name party')
      .sort('-timestamp');
    
    res.status(200).json({
      success: true,
      count: votes.length,
      data: votes
    });
  } catch (error) {
    console.error('Get voting history error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};