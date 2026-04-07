// const jwt = require('jsonwebtoken');
// const User = require('../models/User');

// module.exports = async (req, res, next) => {
//   try {
//     const auth = req.headers.authorization;
//     if (!auth || !auth.startsWith('Bearer ')) {
//       return res.status(401).json({ message: 'Unauthorized' });
//     }
//     const token = auth.split(' ')[1];
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     const user = await User.findById(decoded.userId).select('-passwordHash');
//     if (!user) return res.status(401).json({ message: 'User not found' });
//     req.auth.userid = user;
//     next();
//   } catch (error) {
//     res.status(401).json({ message: 'Invalid token' });
//   }
// };


const { getAuth } = require("@clerk/express");

module.exports = (req, res, next) => {
  try {
    const auth = getAuth(req);

    if (!auth || !auth.userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    req.auth = auth;
    next();
  } catch (error) {
    console.error("Auth error:", error);
    return res.status(401).json({ message: "Invalid token" });
  }
};