const express = require('express');
const { authRequired } = require('../middlewares/authMiddleware');
const userController = require('../controllers/userController');

const router = express.Router();

router.get('/me', authRequired, userController.getMe);
router.get('/users', authRequired, userController.listUsers);

module.exports = router;

