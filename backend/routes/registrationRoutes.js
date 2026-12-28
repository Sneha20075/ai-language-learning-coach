const express = require('express');
const router = express.Router();
const { verifyToken, requireAdmin } = require('./verifyToken');
const {
  createRegistration,
  getAllRegistrations,
} = require('../controllers/registrationController');

router.post('/preregister', createRegistration);
router.get('/registrations', verifyToken, requireAdmin, getAllRegistrations);

module.exports = router;
