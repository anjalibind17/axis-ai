import api from "./api";

export const startCodingInterview = async (payload) => {
  const { data } = await api.post("/interview/coding/start", payload);
  return data;
};

export const runCodingInterviewCode = async (payload) => {
  const { data } = await api.post("/interview/coding/run", payload);
  return data;
};

export const submitCodingInterview = async (payload) => {
  const { data } = await api.post("/interview/coding/submit", payload);
  return data;
};

export const getCodingFollowUp = async (payload) => {
  const { data } = await api.post("/interview/coding/follow-up", payload);
  return data;
};

export const finishCodingInterview = async (sessionId) => {
  const { data } = await api.post("/interview/coding/finish", { sessionId });
  return data;
};

export const getCodingInterviewHistory = async () => {
  const { data } = await api.get("/interview/coding/history");
  return data;
};

export const getCodingInterviewReport = async (id) => {
  const { data } = await api.get(`/interview/coding/report/${id}`);
  return data;
};

export const deleteCodingInterview = async (id) => {
  const { data } = await api.delete(`/interview/coding/${id}`);
  return data;
};
