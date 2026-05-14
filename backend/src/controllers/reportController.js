const ResumeReport = require('../models/ResumeReport');
const Roadmap = require('../models/Roadmap');
const InterviewSession = require('../models/InterviewSession');
const ChatSession = require('../models/ChatSession');

exports.summary = async (req, res, next) => {
  try {
    const clerkUserId = req.auth.userId;

    const [resumeReports, roadmaps, interviews, chats] = await Promise.all([
      ResumeReport.find({ userId: clerkUserId }).sort({ createdAt: -1 }).limit(5),
      Roadmap.find({
        $or: [{ createdBy: clerkUserId }, { userId: clerkUserId }],
      }).sort({ createdAt: -1 }).limit(5),
      InterviewSession.find({ userId: clerkUserId }).sort({ createdAt: -1 }).limit(5),
      ChatSession.find({ userId: clerkUserId }).sort({ createdAt: -1 }).limit(5)
    ]);

    res.json({ resumeReports, roadmaps, interviews, chats });
  } catch (error) {
    next(error);
  }
};
