const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signToken } = require('../utils/jwt');

const zod = require('zod');
const z = zod.z ?? zod;

const usernameSchema = z
  .string()
  .min(3, 'Username too short')
  .max(20, 'Username too long')
  .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers and underscore are allowed');

const registerSchema = z.object({
  username: usernameSchema,
  password: z.string().min(6).max(72),
  profileImage: z
    .string()
    .optional()
    .refine((v) => {
      if (!v) return true;
      if (v === '') return true;
      try {
        // eslint-disable-next-line no-new
        new URL(v);
        return true;
      } catch {
        return false;
      }
    }, { message: 'profileImage must be a valid URL' }),
});

const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(6).max(72),
});

async function register(req, res) {
  try {
    const body = registerSchema.parse(req.body);

    const existing = await User.findOne({ username: body.username });
    if (existing) return res.status(409).json({ error: 'Username already exists' });

    const passwordHash = await bcrypt.hash(body.password, 10);

    const user = await User.create({
      username: body.username,
      passwordHash,
      profileImage: body.profileImage || '',
    });

    const token = signToken({ sub: user._id.toString(), username: user.username });
    return res.status(201).json({ token, user: user.toPublic() });
  } catch (e) {
    if (e?.issues) return res.status(400).json({ error: 'Invalid data', details: e.issues });
    return res.status(500).json({ error: 'Server error' });
  }
}

async function login(req, res) {
  try {
    const body = loginSchema.parse(req.body);
    const user = await User.findOne({ username: body.username });
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = await bcrypt.compare(body.password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken({ sub: user._id.toString(), username: user.username });
    return res.status(200).json({ token, user: user.toPublic() });
  } catch (e) {
    if (e?.issues) return res.status(400).json({ error: 'Invalid data', details: e.issues });
    return res.status(500).json({ error: 'Server error' });
  }
}

module.exports = {
  register,
  login,
};

