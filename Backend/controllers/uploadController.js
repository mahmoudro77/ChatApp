const { UPLOAD_DIR } = require('../utils/config');

function uploadUrl(filename) {
  // Frontend will prefix with http://localhost:5000
  return `/uploads/${filename}`;
}

async function upload(req, res) {
  if (!req.file) return res.status(400).json({ error: 'Missing file' });
  // req.file already sanitized by multer options
  return res.status(201).json({
    file: {
      url: uploadUrl(req.file.filename),
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
    },
  });
}

module.exports = {
  upload,
};

