const express = require('express');
const router = express.Router();
const { protectAdmin, hasPermission, restrictTo } = require('../middleware/auth');
const {
  registerAdmin,
  loginAdmin,
  getDashboardStats,
  createElection,
  publishElection,
  getAllElections,
  getElectionById,
  updateElection,
  deleteElection,
  addCandidate,
  getCandidates,
  updateCandidate,
  deleteCandidate,
  getElectionVotes,
  getElectionResults,
  publishResults,
  getAllUsers,
  getUserDetails
} = require('../controllers/adminController');

// Public routes
router.post('/login', loginAdmin);

// Protected routes
router.use(protectAdmin);

// Admin management (superadmin only)
router.post('/register', restrictTo('superadmin'), registerAdmin);

// Dashboard
router.get('/dashboard', hasPermission('view_reports'), getDashboardStats);

// Election management
router.post('/elections', hasPermission('create_election'), createElection);
router.get('/elections', hasPermission('view_reports'), getAllElections);
router.get('/elections/:id', hasPermission('view_reports'), getElectionById);
router.put('/elections/:id', hasPermission('edit_election'), updateElection);
router.delete('/elections/:id', hasPermission('delete_election'), deleteElection);
router.put('/elections/:id/publish', hasPermission('edit_election'), publishElection);

// Candidate management
router.post('/elections/:id/candidates', hasPermission('manage_candidates'), addCandidate);
router.get('/elections/:id/candidates', hasPermission('view_reports'), getCandidates);
router.put('/candidates/:id', hasPermission('manage_candidates'), updateCandidate);
router.delete('/candidates/:id', hasPermission('manage_candidates'), deleteCandidate);

// Votes and results
router.get('/elections/:id/votes', hasPermission('view_votes'), getElectionVotes);
router.get('/elections/:id/results', hasPermission('view_votes'), getElectionResults);
router.post('/elections/:id/publish-results', hasPermission('publish_results'), publishResults);

// User management
router.get('/users', hasPermission('view_users'), getAllUsers);
router.get('/users/:id', hasPermission('view_users'), getUserDetails);

module.exports = router;