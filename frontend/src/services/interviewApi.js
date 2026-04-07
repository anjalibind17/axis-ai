import api from "./api";

export const startInterviewSession = async (payload) => {
  const { data } = await api.post("/interview/start", payload);
  return data;
};

export const fetchInterviewSessions = async () => {
  const { data } = await api.get("/interview/sessions");
  return data;
};

export const fetchInterviewSession = async (sessionId) => {
  const { data } = await api.get(`/interview/sessions/${sessionId}`);
  return data;
};

export const submitInterviewAnswer = async (sessionId, payload) => {
  const { data } = await api.post(`/interview/${sessionId}/answer`, payload);
  return data;
};

export const fetchNextInterviewQuestion = async (sessionId) => {
  const { data } = await api.post(`/interview/${sessionId}/next-question`);
  return data;
};

export const fetchInterviewReport = async (sessionId) => {
  const { data } = await api.get(`/interview/report/${sessionId}`);
  return data;
};

export const deleteInterviewSession = async (sessionId) => {
  const { data } = await api.delete(`/interview/sessions/${sessionId}`);
  return data;
};
