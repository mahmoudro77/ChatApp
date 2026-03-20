const User = require('../models/User');

async function getMe(req, res) {
  const userId = req.auth?.userId;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  return res.json({ user: user.toPublic() });
}

async function listUsers(req, res) {
  const userId = req.auth?.userId;
  const users = await User.find({ _id: { $ne: userId } })
    .select('username profileImage isOnline lastSeen')
    .sort({ isOnline: -1, lastSeen: -1 })
    .limit(50);

  return res.json({
    users: users.map((u) => u.toPublic()),
  });
}

module.exports = {
  getMe,
  listUsers,
};

