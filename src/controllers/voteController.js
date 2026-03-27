const Vote = require('../models/Vote');
const Election = require('../models/Election');
const Candidate = require('../models/Candidate');

// @desc    Cast a vote
// @route   POST /api/votes/cast
exports.castVote = async (req, res) => {
  try {
    const { electionId, candidateId } = req.body;
    const voterId = req.ip;
    
    if (!electionId || !candidateId) {
      return res.status(400).json({
        success: false,
        error: 'Please provide electionId and candidateId'
      });
    }
    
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
    
    const candidate = await Candidate.findOne({
      _id: candidateId,
      electionId: electionId,
      isActive: true
    });
    
    if (!candidate) {
      return res.status(404).json({
        success: false,
        error: 'Candidate not found or not active in this election'
      });
    }
    
    const existingVote = await Vote.findOne({
      electionId,
      voterId
    });
    
    if (existingVote) {
      return res.status(400).json({
        success: false,
        error: 'You have already voted in this election'
      });
    }
    
    const vote = await Vote.create({
      electionId,
      candidateId,
      voterId,
      ipAddress: req.ip,
      userAgent: req.get('user-agent') || ''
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

// @desc    Check if voter has voted
// @route   GET /api/votes/status/:electionId
exports.getVoteStatus = async (req, res) => {
  try {
    const { electionId } = req.params;
    const voterId = req.ip;
    
    const vote = await Vote.findOne({
      electionId,
      voterId
    });
    
    res.status(200).json({
      success: true,
      data: {
        hasVoted: !!vote,
        votedAt: vote ? vote.timestamp : null
      }
    });
  } catch (error) {
    console.error('Get vote status error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
};

// @desc    Get election results
// @route   GET /api/votes/results/:electionId
exports.getElectionResults = async (req, res) => {
  try {
    const { electionId } = req.params;
    
    const election = await Election.findById(electionId);
    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }
    
    const candidates = await Candidate.find({
      electionId,
      isActive: true
    }).sort('-voteCount');
    
    const totalVotes = election.totalVotes;
    const results = {
      election: {
        id: election._id,
        title: election.title,
        status: election.status,
        startDate: election.startDate,
        endDate: election.endDate,
        totalVotes: totalVotes
      },
      candidates: candidates.map(candidate => ({
        id: candidate._id,
        name: candidate.name,
        party: candidate.party,
        bio: candidate.bio,
        imageUrl: candidate.imageUrl,
        voteCount: candidate.voteCount,
        percentage: totalVotes > 0 
          ? ((candidate.voteCount / totalVotes) * 100).toFixed(2)
          : 0
      }))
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

// @desc    Get all votes for an election
// @route   GET /api/votes/election/:electionId
exports.getElectionVotes = async (req, res) => {
  try {
    const { electionId } = req.params;
    
    const votes = await Vote.find({ electionId })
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