const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
const path = require('path');

const { CLIENT_ORIGIN, MONGODB_URI, PORT, UPLOAD_DIR } = require('./utils/config');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const roomRoutes = require('./routes/roomRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const { seedPublicRooms } = require('./utils/seedRooms');

function createApp() {
  const app = express();

  app.use(
    cors({
      origin: CLIENT_ORIGIN,
    })
  );
  app.use(helmet());
  app.use(express.json({ limit: '1mb' }));

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 500,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  // Uploads (images/files) for quick local demo
  app.use('/uploads', express.static(path.join(__dirname, UPLOAD_DIR)));

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/rooms', roomRoutes);
  app.use('/api', uploadRoutes);

  return app;
}

async function initDb() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(MONGODB_URI);
  await seedPublicRooms();
}

module.exports = {
  createApp,
  initDb,
  PORT,
};

