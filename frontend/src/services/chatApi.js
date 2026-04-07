import api from "./api";

export async function createChatSession(title = "New Chat") {
  const res = await api.post("/chat/sessions", { title });
  return res.data;
}

export async function getChatSessions() {
  const res = await api.get("/chat/sessions");
  return res.data;
}

export async function getChatSessionById(sessionId) {
  const res = await api.get(`/chat/sessions/${sessionId}`);
  return res.data;
}

export async function sendChatMessage(sessionId, message) {
  const res = await api.post("/chat/message", { sessionId, message });
  return res.data;
}

export async function deleteChatSession(sessionId) {
  const res = await api.delete(`/chat/sessions/${sessionId}`);
  return res.data;
}
