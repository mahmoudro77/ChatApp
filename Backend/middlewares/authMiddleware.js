const { verifyToken } = require('../utils/jwt');
const zod = require('zod');
const z = zod.z ?? zod;

const authHeaderSchema = z
  .string()
  .optional()
  .refine((v) => !v || v.startsWith('Bearer '), {
    message: 'Invalid Authorization header format',
  });

function authRequired(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    authHeaderSchema.parse(authHeader);

    if (!authHeader) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const decoded = verifyToken(token);
    req.auth = { userId: decoded.sub };
    return next();
  } catch (e) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

module.exports = {
  authRequired,
};

