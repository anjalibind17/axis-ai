import api from "./api";

export const setupInterview = async (payload) => {
  const { data } = await api.post("/interview/setup", payload, {
    headers: payload instanceof FormData ? { "Content-Type": "multipart/form-data" } : undefined,
  });
  return data;
};

export const createInterviewSession = async (payload) => {
  const { data } = await api.post("/interview/start", payload);
  return data;
};

export const getInterviewSession = async (sessionId) => {
  const { data } = await api.get(`/interview/session/${sessionId}`);
  return data;
};

export const submitInterviewAnswer = async (sessionId, payload) => {
  const { data } = await api.post("/interview/evaluate", { sessionId, ...payload });
  return data;
};

export const getNextInterviewQuestion = async (sessionId) => {
  const { data } = await api.post("/interview/question", { sessionId });
  return data;
};

export const endInterviewSession = async (sessionId) => {
  const { data } = await api.post("/interview/finish", { sessionId });
  return data;
};

export const getInterviewHistory = async () => {
  const { data } = await api.get("/interview/history");
  return data;
};

export const getInterviewPreparationAnalytics = async () => {
  const { data } = await api.get("/interview/preparation/analytics");
  return data;
};

export const getInterviewReport = async (sessionId) => {
  const { data } = await api.get(`/interview/report/${sessionId}`);
  return data;
};

export const deleteInterviewSession = async (sessionId) => {
  const { data } = await api.delete(`/interview/session/${sessionId}`);
  return data;
};

export const startInterviewSession = createInterviewSession;
export const fetchInterviewSessions = getInterviewHistory;
export const fetchInterviewSession = getInterviewSession;
export const fetchNextInterviewQuestion = getNextInterviewQuestion;
export const fetchInterviewReport = getInterviewReport;
