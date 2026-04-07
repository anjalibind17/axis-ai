const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  text: { type: String, required: true }
}, { _id: false, timestamps: true });

const chatSessionSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  title: { type: String, default: 'New Chat' },
  messages: { type: [messageSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('ChatSession', chatSessionSchema);
