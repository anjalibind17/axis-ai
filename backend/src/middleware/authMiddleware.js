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


const jwt = require("jsonwebtoken");
const { getAuth } = require("@clerk/express");
const User = require("../models/User");

module.exports = async (req, res, next) => {
  try {
    const clerkAuth = getAuth(req);

    if (clerkAuth?.userId) {
      req.auth = clerkAuth;
      return next();
    }

    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-passwordHash");

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    req.auth = {
      userId: user._id.toString(),
      userid: user,
      source: "jwt",
    };

    return next();
  } catch (error) {
    console.error("Auth error:", error);
    return res.status(401).json({ message: "Invalid token" });
  }
};
