const ChatSession = require("../models/ChatSession");
const { generateText } = require("../services/geminiService");
const { chatPrompt } = require("../services/promptService");

exports.createSession = async (req, res, next) => {
  try {
    const userId = req.auth.userId;

    const session = await ChatSession.create({
      userId,
      title: req.body.title?.trim() || "New Chat",
      messages: [],
    });

    res.status(201).json({
      success: true,
      session,
    });
  } catch (error) {
    next(error);
  }
};

exports.getSessions = async (req, res, next) => {
  try {
    const userId = req.auth.userId;

    const sessions = await ChatSession.find({ userId })
      .sort({ updatedAt: -1 })
      .select("_id title updatedAt createdAt");

    res.json({
      success: true,
      sessions,
    });
  } catch (error) {
    next(error);
  }
};

exports.getSession = async (req, res, next) => {
  try {
    const userId = req.auth.userId;

    const session = await ChatSession.findOne({
      _id: req.params.id,
      userId,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Chat session not found",
      });
    }

    res.json({
      success: true,
      session,
    });
  } catch (error) {
    next(error);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const userId = req.auth.userId;
    const { sessionId, message } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: "sessionId is required",
      });
    }

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    const cleanMessage = message.trim();

    const session = await ChatSession.findOne({
      _id: sessionId,
      userId,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Chat session not found",
      });
    }

    session.messages.push({
      role: "user",
      text: cleanMessage,
    });

    if (
      !session.title ||
      session.title === "New Chat" ||
      session.messages.length <= 1
    ) {
      session.title =
        cleanMessage.length > 40
          ? cleanMessage.slice(0, 40) + "..."
          : cleanMessage;
    }

    const recentMessages = session.messages.slice(-8);
    const prompt = chatPrompt(recentMessages, cleanMessage);
    const reply = (await generateText(prompt)).trim();

    session.messages.push({
      role: "assistant",
      text: reply || "Hi! How can I help you?",
    });

    await session.save();

    res.json({
      success: true,
      reply,
      session,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteSession = async (req, res, next) => {
  try {
    const userId = req.auth.userId;

    const session = await ChatSession.findOneAndDelete({
      _id: req.params.id,
      userId,
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Chat session not found",
      });
    }

    res.json({
      success: true,
      message: "Chat deleted",
    });
  } catch (error) {
    next(error);
  }
};
