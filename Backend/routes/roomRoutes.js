const express = require('express');
const { authRequired } = require('../middlewares/authMiddleware');
const roomController = require('../controllers/roomController');

const router = express.Router();

router.get('/', authRequired, roomController.listRooms);
router.get('/private/:otherUserId', authRequired, roomController.getOrCreatePrivateRoom);
router.get('/:roomId/messages', authRequired, roomController.getRoomMessages);

module.exports = router;

