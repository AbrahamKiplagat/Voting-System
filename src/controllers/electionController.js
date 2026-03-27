const Election = require('../models/Election');

// @desc    Create a new election
// @route   POST /api/elections
exports.createElection = async (req, res) => {
  try {
    const { title, description, startDate, endDate } = req.body;

    if (!title || !description || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Please provide all required fields: title, description, startDate, endDate'
      });
    }

    const election = await Election.create({
      title,
      description,
      startDate,
      endDate,
      createdBy: req.ip
    });

    res.status(201).json({
      success: true,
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

// @desc    Get all elections
// @route   GET /api/elections
exports.getAllElections = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    
    let query = {};
    if (status) {
      query.status = status;
    }

    const elections = await Election.find(query)
      .populate('candidates', 'name party voteCount')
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

// @desc    Get single election
// @route   GET /api/elections/:id
exports.getElectionById = async (req, res) => {
  try {
    const election = await Election.findById(req.params.id)
      .populate('candidates', 'name party bio voteCount imageUrl');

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
// @route   PUT /api/elections/:id
exports.updateElection = async (req, res) => {
  try {
    let election = await Election.findById(req.params.id);

    if (!election) {
      return res.status(404).json({
        success: false,
        error: 'Election not found'
      });
    }

    if (election.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: 'Cannot update a completed election'
      });
    }

    election = await Election.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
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
// @route   DELETE /api/elections/:id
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