const express = require('express');
const router = express.Router();
const {
  createElection,
  getAllElections,
  getElectionById,
  updateElection,
  deleteElection
} = require('../controllers/electionController');

router.route('/')
  .post(createElection)
  .get(getAllElections);

router.route('/:id')
  .get(getElectionById)
  .put(updateElection)
  .delete(deleteElection);

module.exports = router;