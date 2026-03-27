const express = require('express');
const router = express.Router();
const { protectUser } = require('../middleware/auth');
const {
  registerUser,
  loginUser,
  getUserProfile,
  getActiveElections,
  getCompletedElections,
  castVote,
  getVotingHistory
} = require('../controllers/userController');

// Public routes
router.post('/register', registerUser);
router.post('/login', loginUser);

// Protected routes
router.use(protectUser);
router.get('/profile', getUserProfile);
router.get('/elections/active', getActiveElections);
router.get('/elections/completed', getCompletedElections);
router.post('/vote', castVote);
router.get('/voting-history', getVotingHistory);

module.exports = router;