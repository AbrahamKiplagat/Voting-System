    const Candidate = require('../models/Candidate');
const Election = require('../models/Election');

// @desc    Add candidate to election
// @route   POST /api/candidates
exports.addCandidate = async (req, res) => {
  try {
    const { name, party, bio, electionId, imageUrl } = req.body;

    if (!name || !party || !bio || !electionId) {
      return res.status(400).json({
        success: false,
        error: 'Please provide name, party, bio, and electionId'
      });
    }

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
      electionId,
      imageUrl
    });

    election.candidates.push(candidate._id);
    await election.save();

    res.status(201).json({
      success: true,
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

// @desc    Get candidates by election
// @route   GET /api/candidates/election/:electionId
exports.getCandidatesByElection = async (req, res) => {
  try {
    const candidates = await Candidate.find({
      electionId: req.params.electionId,
      isActive: true
    }).sort('-voteCount');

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
// @route   PUT /api/candidates/:id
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
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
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

// @desc    Delete candidate (soft delete)
// @route   DELETE /api/candidates/:id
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

    candidate.isActive = false;
    await candidate.save();

    res.status(200).json({
      success: true,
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