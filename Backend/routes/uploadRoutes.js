const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const { authRequired } = require('../middlewares/authMiddleware');
const uploadController = require('../controllers/uploadController');
const { UPLOAD_DIR } = require('../utils/config');

const absoluteUploadDir = path.join(__dirname, '..', UPLOAD_DIR);
fs.mkdirSync(absoluteUploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: absoluteUploadDir,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '';
    const safeExt = ext.replace(/[^a-z0-9.]/gi, '');
    const filename = `${Date.now()}-${Math.random().toString(16).slice(2)}${safeExt}`;
    cb(null, filename);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const ok =
      file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf' || file.mimetype.startsWith('text/');
    cb(ok ? null : new Error('Invalid file type'), ok);
  },
});

const router = express.Router();

router.post('/uploads', authRequired, upload.single('file'), uploadController.upload);

module.exports = router;

