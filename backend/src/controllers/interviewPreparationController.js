const MockInterviewSession = require("../models/MockInterviewSession");
const CodingInterviewSession = require("../models/CodingInterviewSession");

const clampScore = (value, fallback = 0) => {
  const score = Number(value);
  if (Number.isNaN(score)) return fallback;
  const normalized = score > 10 ? score : score * 10;
  return Math.max(0, Math.min(100, Math.round(normalized)));
};

const getMockScore = (session) => {
  if (session.finalReport?.overallScore != null) {
    return clampScore(session.finalReport.overallScore);
  }

  if (session.scores?.length) {
    const average = session.scores.reduce((sum, score) => sum + Number(score || 0), 0) / session.scores.length;
    return clampScore(average);
  }

  return 0;
};

const getCodingScore = (session) => clampScore(session.report?.overallScore);

const average = (values, fallback = 0) => {
  const clean = values.map(Number).filter((value) => !Number.isNaN(value) && value > 0);
  if (!clean.length) return fallback;
  return Math.round(clean.reduce((sum, value) => sum + value, 0) / clean.length);
};

exports.analytics = async (req, res, next) => {
  try {
    const userId = req.auth.userId;
    const [mockSessions, codingSessions] = await Promise.all([
      MockInterviewSession.find({ userId }).sort({ updatedAt: -1 }).limit(30).lean(),
      CodingInterviewSession.find({ userId }).sort({ updatedAt: -1 }).limit(30).lean(),
    ]);

    const sessions = [
      ...mockSessions.map((session) => ({
        id: session._id,
        mode: "mock",
        company: session.company,
        round: session.section,
        difficulty: session.difficulty,
        status: session.status,
        score: getMockScore(session),
        confidenceScore: average((session.answers || []).map((answer) => answer.confidenceScore)),
        communicationScore: average((session.answers || []).map((answer) => answer.communicationScore)),
        technicalScore: average((session.answers || []).map((answer) => answer.technicalAccuracyScore)),
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      })),
      ...codingSessions.map((session) => ({
        id: session._id,
        mode: "coding",
        company: session.company,
        round: session.topic,
        difficulty: session.difficulty,
        status: session.status,
        score: getCodingScore(session),
        confidenceScore: clampScore(session.evaluation?.communication),
        communicationScore: clampScore(session.report?.communicationScore),
        technicalScore: clampScore(session.report?.codingScore),
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      })),
    ].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));

    const scoredSessions = sessions.filter((session) => session.score > 0);
    const averageScore = scoredSessions.length
      ? Math.round(scoredSessions.reduce((sum, session) => sum + session.score, 0) / scoredSessions.length)
      : 0;

    const weakTopics = sessions
      .filter((session) => session.score > 0 && session.score < 70)
      .map((session) => session.round)
      .filter(Boolean)
      .slice(0, 8);

    const topicMap = new Map();
    sessions.forEach((session) => {
      const topic = session.round || "General";
      const current = topicMap.get(topic) || { topic, attempts: 0, totalScore: 0 };
      current.attempts += 1;
      current.totalScore += session.score || 0;
      topicMap.set(topic, current);
    });

    const topicHeatmap = Array.from(topicMap.values()).map((item) => ({
      topic: item.topic,
      attempts: item.attempts,
      score: item.attempts ? Math.round(item.totalScore / item.attempts) : 0,
    }));

    res.json({
      overview: {
        totalSessions: sessions.length,
        completedSessions: sessions.filter((session) => session.status === "completed").length,
        averageScore,
        readinessScore: averageScore ? Math.min(100, averageScore + 7) : 0,
        dailyStreak: Math.max(0, Math.min(14, scoredSessions.length)),
      },
      recentSessions: sessions.slice(0, 8),
      trend: scoredSessions
        .slice(0, 10)
        .reverse()
        .map((session) => ({
          date: session.updatedAt || session.createdAt,
          score: session.score,
          mode: session.mode,
        })),
      confidenceTrend: scoredSessions
        .slice(0, 10)
        .reverse()
        .map((session) => ({
          date: session.updatedAt || session.createdAt,
          score: session.confidenceScore || session.score,
          mode: session.mode,
        })),
      weakTopics,
      topicHeatmap,
      scoreBreakdown: {
        technical: average(sessions.map((session) => session.technicalScore)),
        communication: average(sessions.map((session) => session.communicationScore)),
        confidence: average(sessions.map((session) => session.confidenceScore)),
      },
      roadmap: [
        "Complete one company-specific mock interview.",
        "Revise the weakest topic from the last three sessions.",
        "Practice one voice answer with a 90-second timer.",
        "Review ideal answers and save notes before the next round.",
      ],
    });
  } catch (error) {
    next(error);
  }
};
