const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('./config');

function signToken(payload, opts = {}) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: opts.expiresIn || '7d',
  });
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = {
  signToken,
  verifyToken,
};

