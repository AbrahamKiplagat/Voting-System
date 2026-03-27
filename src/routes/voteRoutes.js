const express = require('express');
const router = express.Router();
const {
  castVote,
  getVoteStatus,
  getElectionResults,
  getElectionVotes
} = require('../controllers/voteController');

router.post('/cast', castVote);
router.get('/status/:electionId', getVoteStatus);
router.get('/results/:electionId', getElectionResults);
router.get('/election/:electionId', getElectionVotes);

module.exports = router;