require('dotenv').config();
const MONGODB_URI = process.env.MONGODB_URI;

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_me";
const PORT = Number(process.env.PORT || 5000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "uploads";

module.exports = {
  MONGODB_URI,
  JWT_SECRET,
  PORT,
  CLIENT_ORIGIN,
  UPLOAD_DIR,
};
