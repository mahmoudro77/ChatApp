const mongoose = require('mongoose');

const RoomSchema = new mongoose.Schema(
  {
    roomType: { type: String, enum: ['public', 'private'], required: true, index: true },
    name: { type: String, default: '' },
    memberIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }],
  },
  { timestamps: true }
);

RoomSchema.index({ roomType: 1, memberIds: 1 });

module.exports = mongoose.model('Room', RoomSchema);

