const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

exports.signup = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required' });
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json({ token: signToken(user._id), user: { id: user._id, name: user.name, email: user.email, targetRole: user.targetRole, level: user.level, dailyStudyTime: user.dailyStudyTime } });
  } catch (error) { next(error); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ message: 'Invalid credentials' });
    res.json({ token: signToken(user._id), user: { id: user._id, name: user.name, email: user.email, targetRole: user.targetRole, level: user.level, dailyStudyTime: user.dailyStudyTime } });
  } catch (error) { next(error); }
};

exports.me = async (req, res) => {
  res.json({ user: req.auth.userid });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { targetRole, level, dailyStudyTime } = req.body;
    const user = await User.findByIdAndUpdate(req.auth.userid._id, { targetRole, level, dailyStudyTime }, { new: true }).select('-passwordHash');
    res.json({ user });
  } catch (error) { next(error); }
};
