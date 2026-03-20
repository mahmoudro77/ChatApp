const Room = require('../models/Room');

async function seedPublicRooms() {
  const existing = await Room.find({ roomType: 'public' }).select('_id');
  if (existing.length > 0) return;

  const roomsToCreate = ['Room 1', 'Room 2', 'Room 3'].map((name) => ({
    roomType: 'public',
    name,
    memberIds: [],
  }));

  await Room.insertMany(roomsToCreate);
}

module.exports = { seedPublicRooms };

