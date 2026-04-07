const fetch = require("node-fetch");
const OpenAI = require("openai");

const openai =
  process.env.OPENAI_API_KEY
    ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    : null;
const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || "llama-3.1-8b-instant";

const isQuotaError = (message = "") =>
  /quota|rate limit|429|billing|insufficient_quota|exceeded your current quota/i.test(
    message
  );

const buildQuotaError = () => {
  const error = new Error("AI provider quota reached");
  error.statusCode = 429;
  error.userMessage =
    "AI limit reached right now. Please wait a minute and try again, or add a working Gemini/OpenAI/Groq API key.";
  return error;
};

const generateWithOpenAI = async (prompt) => {
  if (!openai) {
    throw new Error("OPENAI_API_KEY is missing in .env");
  }

  try {
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    return response.choices?.[0]?.message?.content?.trim() || "";
  } catch (error) {
    if (isQuotaError(error?.message)) {
      throw buildQuotaError();
    }
    throw error;
  }
};

const generateWithGroq = async (prompt) => {
  if (!GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing in .env");
  }

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    }),
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    const message = data?.error?.message || "Groq API request failed";
    if (isQuotaError(message)) {
      throw buildQuotaError();
    }
    throw new Error(message);
  }

  return data?.choices?.[0]?.message?.content?.trim() || "";
};

const generateText = async (prompt) => {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  if (!GEMINI_API_KEY) {
    if (openai) return generateWithOpenAI(prompt);
    if (GROQ_API_KEY) return generateWithGroq(prompt);

    throw new Error(
      "GEMINI_API_KEY, OPENAI_API_KEY, or GROQ_API_KEY is required in .env"
    );
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || data.error) {
      const message = data?.error?.message || "Gemini API request failed";
      const error = isQuotaError(message) ? buildQuotaError() : new Error(message);
      throw error;
    }

    return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } catch (error) {
    if (error.statusCode === 429 || isQuotaError(error.message || "")) {
      if (openai) {
        try {
          return await generateWithOpenAI(prompt);
        } catch (openaiError) {
          if (!(openaiError.statusCode === 429 || isQuotaError(openaiError.message || ""))) {
            throw openaiError;
          }
        }
      }

      if (GROQ_API_KEY) {
        return generateWithGroq(prompt);
      }

      throw buildQuotaError();
    }

    throw error;
  }
};

module.exports = { generateText };
