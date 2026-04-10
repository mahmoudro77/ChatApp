const Room = require('../models/Room');
const Message = require('../models/Message');
const User = require('../models/User');

function roomIdFromParam(req) {
  return req.params.roomId;
}

async function listRooms(req, res) {
  const userId = req.auth?.userId;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const [publicRooms, privateRooms] = await Promise.all([
    Room.find({ roomType: 'public' }).select('name _id roomType').sort({ createdAt: 1 }),
    Room.find({ roomType: 'private', memberIds: userId })
      .select('_id roomType memberIds')
      .sort({ createdAt: -1 }),
  ]);

  const privateRoomsWithOther = await Promise.all(
    privateRooms.map(async (room) => {
      const otherUserId = room.memberIds.find((id) => id.toString() !== userId.toString());
      const other = await User.findById(otherUserId).select('username profileImage isOnline lastSeen');
      return {
        id: room._id.toString(),
        roomType: room.roomType,
        otherUser: other ? other.toPublic() : null,
      };
    })
  );

  return res.json({
    rooms: [
      ...publicRooms.map((r) => ({ id: r._id.toString(), roomType: r.roomType, name: r.name })),
      ...privateRoomsWithOther,
    ],
  });
}

async function getOrCreatePrivateRoom(req, res) {
  const userId = req.auth?.userId;
  const otherUserId = req.params.otherUserId;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });
  if (!otherUserId) return res.status(400).json({ error: 'Missing otherUserId' });
  if (otherUserId.toString() === userId.toString()) return res.status(400).json({ error: 'Invalid user' });

  const other = await User.findById(otherUserId);
  if (!other) return res.status(404).json({ error: 'User not found' });

  let room = await Room.findOne({
    roomType: 'private',
    memberIds: { $all: [userId, otherUserId] },
  });

  if (!room) {
    room = await Room.create({
      roomType: 'private',
      name: '',
      memberIds: [userId, otherUserId],
    });
  }

  return res.json({
    room: { id: room._id.toString(), roomType: room.roomType, otherUser: other.toPublic() },
  });
}

async function getRoomMessages(req, res) {
  const userId = req.auth?.userId;
  const roomId = roomIdFromParam(req);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const room = await Room.findById(roomId).select('roomType memberIds');
  if (!room) return res.status(404).json({ error: 'Room not found' });

  if (room.roomType === 'private') {
    const isMember = room.memberIds.some((id) => id.toString() === userId.toString());
    if (!isMember) return res.status(403).json({ error: 'Forbidden' });
  }

  const limit = Math.min(Number(req.query.limit || 20), 50);
  const before = req.query.before ? new Date(req.query.before) : null;

  const query = { roomId };
  if (before && !Number.isNaN(before.getTime())) {
    query.createdAt = { $lt: before };
  }

  const docs = await Message.find(query)
    .populate('senderId', 'username profileImage isOnline lastSeen')
    .sort({ createdAt: -1 })
    .limit(limit);

  const messages = docs
    .reverse()
    .map((m) => ({
      id: m._id.toString(),
      roomId: m.roomId.toString(),
      sender: m.senderId
        ? {
            id: m.senderId._id.toString(),
            username: m.senderId.username,
            profileImage: m.senderId.profileImage || '',
            isOnline: !!m.senderId.isOnline,
          }
        : null,
      type: m.type,
      text: m.text || '',
      mediaUrl: m.mediaUrl || '',
      mediaName: m.mediaName || '',
      createdAt: m.createdAt,
      deliveredAt: m.deliveredAt || null,
      readAt: m.readAt || null,
      status: m.readAt ? 'read' : m.deliveredAt ? 'delivered' : 'sent',
    }));

  return res.json({
    messages,
    // simple heuristic: if we got full page, we may have more
    hasMore: docs.length === limit,
  });
}

module.exports = {
  listRooms,
  getOrCreatePrivateRoom,
  getRoomMessages,
};

