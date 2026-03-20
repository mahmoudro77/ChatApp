const { verifyToken } = require('../utils/jwt');
const { CLIENT_ORIGIN } = require('../utils/config');
const User = require('../models/User');
const Room = require('../models/Room');
const Message = require('../models/Message');

const zod = require('zod');
const z = zod.z ?? zod;

const sendMessageSchema = z.object({
  roomId: z.string().min(1),
  type: z.enum(['text', 'image', 'file']),
  text: z.string().optional().default(''),
  mediaUrl: z.string().optional().default(''),
  mediaName: z.string().optional().default(''),
});

const typingSchema = z.object({
  roomId: z.string().min(1),
  isTyping: z.boolean(),
});

function buildMessageDTO(messageDoc) {
  return {
    id: messageDoc._id.toString(),
    roomId: messageDoc.roomId.toString(),
    type: messageDoc.type,
    text: messageDoc.text || '',
    mediaUrl: messageDoc.mediaUrl || '',
    mediaName: messageDoc.mediaName || '',
    createdAt: messageDoc.createdAt,
    sender: messageDoc.senderId
      ? {
          id: messageDoc.senderId._id.toString(),
          username: messageDoc.senderId.username,
          profileImage: messageDoc.senderId.profileImage || '',
          isOnline: !!messageDoc.senderId.isOnline,
        }
      : null,
  };
}

function createRateLimiter({ max, windowMs }) {
  const state = new Map(); // socketId -> { count, resetAt }
  return {
    check(socketId) {
      const now = Date.now();
      const s = state.get(socketId);
      if (!s) {
        state.set(socketId, { count: 1, resetAt: now + windowMs });
        return true;
      }
      if (now > s.resetAt) {
        state.set(socketId, { count: 1, resetAt: now + windowMs });
        return true;
      }
      if (s.count >= max) return false;
      s.count += 1;
      return true;
    },
  };
}

const sendLimiter = createRateLimiter({ max: 10, windowMs: 10_000 });
const typingLimiter = createRateLimiter({ max: 30, windowMs: 10_000 });

async function attachSocket(io) {
  // userId -> Set(socketId)
  const userSockets = new Map();

  function addUserSocket(userId, socketId) {
    const set = userSockets.get(userId) || new Set();
    set.add(socketId);
    userSockets.set(userId, set);
    return set;
  }

  function removeUserSocket(userId, socketId) {
    const set = userSockets.get(userId);
    if (!set) return new Set();
    set.delete(socketId);
    if (set.size === 0) userSockets.delete(userId);
    return set;
  }

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Unauthorized'));

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.sub).select('username profileImage isOnline lastSeen');
      if (!user) return next(new Error('Unauthorized'));

      socket.data.userId = user._id.toString();
      socket.data.username = user.username;
      socket.data.profileImage = user.profileImage || '';

      next();
    } catch (e) {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.data.userId;

    // Presence
    const setBefore = userSockets.get(userId);
    addUserSocket(userId, socket.id);
    if (!setBefore || setBefore.size === 0) {
      await User.updateOne({ _id: userId }, { $set: { isOnline: true } });
    }

    // Auto-join all private rooms so notifications work
    const privateRooms = await Room.find({ roomType: 'private', memberIds: userId }).select('_id');
    for (const r of privateRooms) socket.join(r._id.toString());

    io.emit('presenceUpdate', {
      userId,
      isOnline: true,
      lastSeen: null,
      username: socket.data.username,
      profileImage: socket.data.profileImage,
    });

    socket.on('joinRoom', async ({ roomId }) => {
      // Validate room existence
      const room = await Room.findById(roomId).select('roomType memberIds name');
      if (!room) return;

      if (room.roomType === 'private') {
        const isMember = room.memberIds.some((id) => id.toString() === userId.toString());
        if (!isMember) return;
      }

      socket.join(roomId);

      // For public rooms, track membership (used for permission checks later)
      if (room.roomType === 'public') {
        await Room.updateOne(
          { _id: roomId },
          { $addToSet: { memberIds: userId } }
        );
      }
    });

    socket.on('typing', async (payload) => {
      if (!typingLimiter.check(socket.id)) return;
      let data;
      try {
        data = typingSchema.parse(payload);
      } catch {
        return;
      }

      const room = await Room.findById(data.roomId).select('roomType memberIds');
      if (!room) return;

      if (room.roomType === 'private') {
        const isMember = room.memberIds.some((id) => id.toString() === userId.toString());
        if (!isMember) return;
      } else {
        // Public rooms require explicit join via `joinRoom`.
        if (!socket.rooms.has(data.roomId)) return;
      }

      socket.to(data.roomId).emit('typing', {
        roomId: data.roomId,
        userId,
        username: socket.data.username,
        isTyping: data.isTyping,
      });
    });

    socket.on('sendMessage', async (payload) => {
      if (!sendLimiter.check(socket.id)) return;

      let data;
      try {
        data = sendMessageSchema.parse(payload);
      } catch {
        return;
      }

      // Basic content checks
      const type = data.type;
      const text = (data.text || '').trim();
      const mediaUrl = (data.mediaUrl || '').trim();

      if (type === 'text') {
        if (!text) return;
        if (text.length > 1000) return;
      } else if (type === 'image' || type === 'file') {
        if (!mediaUrl) return;
      }

      const room = await Room.findById(data.roomId).select('roomType memberIds');
      if (!room) return;

      if (room.roomType === 'private') {
        const isMember = room.memberIds.some((id) => id.toString() === userId.toString());
        if (!isMember) return;
      } else {
        // Public rooms require explicit join via `joinRoom`.
        if (!socket.rooms.has(data.roomId)) return;

        await Room.updateOne({ _id: data.roomId }, { $addToSet: { memberIds: userId } });
      }

      const message = await Message.create({
        roomId: data.roomId,
        senderId: userId,
        type,
        text: type === 'text' ? text : '',
        mediaUrl: type === 'image' || type === 'file' ? mediaUrl : '',
        mediaName: type === 'image' || type === 'file' ? data.mediaName || '' : '',
      });

      const populated = await Message.findById(message._id).populate('senderId', 'username profileImage isOnline');
      io.to(data.roomId).emit('receiveMessage', buildMessageDTO(populated));
    });

    socket.on('disconnect', async () => {
      const remaining = removeUserSocket(userId, socket.id);
      if (!remaining || remaining.size === 0) {
        await User.updateOne({ _id: userId }, { $set: { isOnline: false, lastSeen: new Date() } });
        io.emit('presenceUpdate', {
          userId,
          isOnline: false,
          lastSeen: new Date(),
          username: socket.data.username,
          profileImage: socket.data.profileImage,
        });
      }
    });
  });
}

module.exports = { attachSocket };

