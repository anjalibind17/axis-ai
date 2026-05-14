import api from "./api";

export const startMockInterview = async (payload) => {
  const { data } = await api.post("/mock-interview/start", payload, {
    headers: payload instanceof FormData ? { "Content-Type": "multipart/form-data" } : undefined,
  });
  return data;
};

export const answerMockInterview = async (payload) => {
  const { data } = await api.post("/mock-interview/answer", payload);
  return data;
};

export const getNextMockQuestion = async (sessionId) => {
  const { data } = await api.post("/mock-interview/next-question", { sessionId });
  return data;
};

export const endMockInterview = async (sessionId) => {
  const { data } = await api.post("/mock-interview/end", { sessionId });
  return data;
};

export const getMockInterviewReport = async (sessionId) => {
  const { data } = await api.get(`/mock-interview/report/${sessionId}`);
  return data;
};

export const getMockInterviewHistory = async () => {
  const { data } = await api.get("/mock-interview/history");
  return data;
};

export const deleteMockInterview = async (sessionId) => {
  const { data } = await api.delete(`/mock-interview/${sessionId}`);
  return data;
};
