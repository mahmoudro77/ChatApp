const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['text', 'image', 'file'], default: 'text', index: true },
    text: { type: String, default: '' },
    mediaUrl: { type: String, default: '' },
    mediaName: { type: String, default: '' },
    deliveredAt: { type: Date, default: null, index: true },
    readAt: { type: Date, default: null, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

MessageSchema.index({ roomId: 1, createdAt: 1 });
MessageSchema.index({ roomId: 1, senderId: 1, readAt: 1, createdAt: 1 });

module.exports = mongoose.model('Message', MessageSchema);

