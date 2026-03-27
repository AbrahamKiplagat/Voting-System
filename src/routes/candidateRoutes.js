const express = require('express');
const router = express.Router();
const {
  addCandidate,
  getCandidatesByElection,
  updateCandidate,
  deleteCandidate
} = require('../controllers/candidateController');

router.route('/')
  .post(addCandidate);

router.route('/election/:electionId')
  .get(getCandidatesByElection);

router.route('/:id')
  .put(updateCandidate)
  .delete(deleteCandidate);

module.exports = router;