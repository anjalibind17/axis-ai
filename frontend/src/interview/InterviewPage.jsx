import { useEffect, useRef, useState } from "react";
import { Bot, Briefcase, LoaderCircle, Mic, Send, Sparkles, User2, Volume2, VolumeX } from "lucide-react";
import DashboardLayout from "../components/common/DashboardLayout";
import api from "../services/api";

const emptyReport = {
  overallScore: "",
  communicationScore: "",
  technicalScore: "",
  confidenceScore: "",
  summary: "",
  strengths: [],
  improvements: [],
};

const interviewRoles = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Software Engineer",
];

const reportCards = [
  { key: "overallScore", label: "Overall Score" },
  { key: "communicationScore", label: "Communication" },
  { key: "technicalScore", label: "Technical" },
  { key: "confidenceScore", label: "Confidence" },
];

export default function InterviewPage() {
  const [selectedRole, setSelectedRole] = useState("Frontend Developer");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [interviewType, setInterviewType] = useState("Technical");

  const [sessionId, setSessionId] = useState(null);
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [displayedQuestion, setDisplayedQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [lastSubmittedAnswer, setLastSubmittedAnswer] = useState("");

  const [report, setReport] = useState(emptyReport);
  const [lastFeedback, setLastFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [isInterviewStarted, setIsInterviewStarted] = useState(false);
  const [isStartingInterview, setIsStartingInterview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAgentTyping, setIsAgentTyping] = useState(false);
  const [isInterviewCompleted, setIsInterviewCompleted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [micSupported, setMicSupported] = useState(false);

  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);
  const speechVoiceRef = useRef(null);
  const answerRef = useRef("");
  const sessionIdRef = useRef(null);
  const currentQuestionRef = useRef("");
  const questionNumberRef = useRef(0);
  const isAgentTypingRef = useRef(false);
  const isSubmittingRef = useRef(false);
  const isInterviewCompletedRef = useRef(false);
  const pendingMicSubmitRef = useRef(false);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 96)}px`;
  }, [answer]);

  useEffect(() => {
    answerRef.current = answer;
    sessionIdRef.current = sessionId;
    currentQuestionRef.current = currentQuestion;
    questionNumberRef.current = questionNumber;
    isAgentTypingRef.current = isAgentTyping;
    isSubmittingRef.current = isSubmitting;
    isInterviewCompletedRef.current = isInterviewCompleted;
  }, [answer, sessionId, currentQuestion, questionNumber, isAgentTyping, isSubmitting, isInterviewCompleted]);

  const submitAnswerText = async (rawAnswer) => {
    const trimmedAnswer = String(rawAnswer || "").trim();
    if (!trimmedAnswer || !sessionIdRef.current || isSubmittingRef.current || isInterviewCompletedRef.current) {
      return;
    }

    setLastSubmittedAnswer(trimmedAnswer);
    setAnswer("");
    answerRef.current = "";
    setLastFeedback("");

    try {
      setIsSubmitting(true);

      const res = await api.post("/interview/answer", {
        sessionId: sessionIdRef.current,
        interviewId: sessionIdRef.current,
        role: selectedRole,
        level: difficulty,
        type: interviewType,
        difficulty,
        interviewType,
        question: currentQuestionRef.current,
        answer: trimmedAnswer,
      });

      setLastFeedback(res.data.feedback || "");

      if (res.data.isCompleted) {
        setIsInterviewCompleted(true);
        setCurrentQuestion("");
        await fetchReport(sessionIdRef.current);
        return;
      }

      if (res.data.nextQuestion) {
        setQuestionNumber(res.data.questionNumber || questionNumberRef.current + 1);
        setCurrentQuestion(res.data.nextQuestion);
      }
    } catch (error) {
      console.error("Submit answer error:", error);
      setErrorMessage("Answer submission failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    const SpeechRecognition =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;

    const canSpeak =
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof window.SpeechSynthesisUtterance !== "undefined";

    setSpeechSupported(Boolean(canSpeak));
    setMicSupported(Boolean(SpeechRecognition));

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-IN";
      recognition.interimResults = true;
      recognition.continuous = true;

      recognition.onresult = (event) => {
        let transcript = "";

        for (let index = 0; index < event.results.length; index += 1) {
          transcript += `${event.results[index][0].transcript} `;
        }

        const nextAnswer = transcript.trim();
        setAnswer(nextAnswer);
        answerRef.current = nextAnswer;
      };

      recognition.onend = async () => {
        setIsListening(false);

        if (
          pendingMicSubmitRef.current &&
          answerRef.current.trim() &&
          !isSubmittingRef.current &&
          !isAgentTypingRef.current &&
          !isInterviewCompletedRef.current
        ) {
          pendingMicSubmitRef.current = false;
          await submitAnswerText(answerRef.current);
          return;
        }

        pendingMicSubmitRef.current = false;
      };

      recognition.onerror = () => {
        setIsListening(false);
        pendingMicSubmitRef.current = false;
        setErrorMessage("Microphone access or speech recognition is not available right now.");
      };

      recognitionRef.current = recognition;
    }

    if (canSpeak && window.speechSynthesis) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        speechVoiceRef.current =
          voices.find((voice) => /en-in|india/i.test(`${voice.lang} ${voice.name}`)) ||
          voices.find((voice) => /^en/i.test(voice.lang)) ||
          null;
      };

      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      }

      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (
      !speechEnabled ||
      !speechSupported ||
      !currentQuestion ||
      !isInterviewStarted ||
      isAgentTyping
    ) {
      return;
    }

    if (typeof window === "undefined" || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    const utterance = new window.SpeechSynthesisUtterance(currentQuestion);
    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;

    if (speechVoiceRef.current) {
      utterance.voice = speechVoiceRef.current;
    }

    window.speechSynthesis.speak(utterance);

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [currentQuestion, isInterviewStarted, isAgentTyping, speechEnabled, speechSupported]);

  useEffect(() => {
    if (!currentQuestion || !isInterviewStarted) return undefined;

    setDisplayedQuestion("");
    setIsAgentTyping(true);
    let index = 0;

    const interval = setInterval(() => {
      index += 1;
      const nextText = currentQuestion.slice(0, index);
      setDisplayedQuestion(nextText);

      if (index >= currentQuestion.length) {
        clearInterval(interval);
        setIsAgentTyping(false);
      }
    }, 16);

    return () => clearInterval(interval);
  }, [currentQuestion, questionNumber, isInterviewStarted]);

  const resetSession = () => {
    setSessionId(null);
    setQuestionNumber(0);
    setTotalQuestions(0);
    setCurrentQuestion("");
    setDisplayedQuestion("");
    setAnswer("");
    setLastSubmittedAnswer("");
    setReport(emptyReport);
    setLastFeedback("");
    setErrorMessage("");
    setIsInterviewCompleted(false);
    setIsListening(false);
    pendingMicSubmitRef.current = false;

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const fetchReport = async (nextSessionId) => {
    try {
      const res = await api.get(`/interview/report/${nextSessionId}`);
      setReport({
        overallScore: res.data.overallScore || "",
        communicationScore: res.data.communicationScore || "",
        technicalScore: res.data.technicalScore || "",
        confidenceScore: res.data.confidenceScore || "",
        summary: res.data.summary || "",
        strengths: res.data.strengths || [],
        improvements: res.data.improvements || [],
      });
    } catch (error) {
      console.error("Report fetch error:", error);
    }
  };

  const handleStartInterview = async () => {
    try {
      setIsStartingInterview(true);
      setIsInterviewStarted(true);
      resetSession();

      const res = await api.post("/interview/start", {
        role: selectedRole,
        level: difficulty,
        type: interviewType,
        difficulty,
        interviewType,
      });

      const nextSessionId = res.data.sessionId || res.data.interviewId || null;

      setSessionId(nextSessionId);
      setQuestionNumber(res.data.questionNumber || 1);
      setTotalQuestions(res.data.totalQuestions || 0);
      setCurrentQuestion(res.data.question || "");
    } catch (error) {
      console.error("Start interview error:", error);
      setIsInterviewStarted(false);
      setErrorMessage("Interview could not be started. Please try again.");
    } finally {
      setIsStartingInterview(false);
    }
  };

  const handleSubmitAnswer = async () => {
    await submitAnswerText(answer);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmitAnswer();
    }
  };

  const handleMicToggle = () => {
    if (!micSupported || !recognitionRef.current || isSubmitting || isInterviewCompleted || isAgentTyping) {
      return;
    }

    setErrorMessage("");

    if (isListening) {
      pendingMicSubmitRef.current = true;
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    try {
      pendingMicSubmitRef.current = true;
      recognitionRef.current.start();
      setIsListening(true);
    } catch (_error) {
      pendingMicSubmitRef.current = false;
      setIsListening(false);
      setErrorMessage("Microphone could not be started. Please allow browser permission and try again.");
    }
  };

  return (
    <DashboardLayout title="AI Mock Interview">
      <div className="space-y-5">
        <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end">
            <div className="flex-1">
              <label className="mb-2 block text-[13px] font-medium text-slate-700">
                Target Role
              </label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[14px] text-slate-700 outline-none focus:border-violet-400"
              >
                {interviewRoles.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </div>

            <div className="flex-1">
              <label className="mb-2 block text-[13px] font-medium text-slate-700">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[14px] text-slate-700 outline-none focus:border-violet-400"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>

            <div className="flex-1">
              <label className="mb-2 block text-[13px] font-medium text-slate-700">
                Interview Type
              </label>
              <select
                value={interviewType}
                onChange={(e) => setInterviewType(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[14px] text-slate-700 outline-none focus:border-violet-400"
              >
                <option>Technical</option>
                <option>HR</option>
                <option>Project Based</option>
                <option>Mixed</option>
              </select>
            </div>

            <div className="xl:w-auto">
              <button
                onClick={handleStartInterview}
                disabled={isStartingInterview || isSubmitting}
                className="w-full rounded-2xl bg-slate-900 px-6 py-3 text-[14px] font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 xl:w-auto"
              >
                {isStartingInterview ? "Starting..." : "Start Interview Agent"}
              </button>
            </div>
          </div>
        </div>

        {errorMessage ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorMessage}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_360px]">
          <section className="flex min-h-[72vh] flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[18px] font-semibold text-slate-900">
                    Interview Agent
                  </h2>
                  <p className="text-sm text-slate-500">
                    {selectedRole} • {difficulty} • {interviewType}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSpeechEnabled((prev) => !prev)}
                  disabled={!speechSupported}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  title={speechEnabled ? "Mute agent voice" : "Unmute agent voice"}
                >
                  {speechEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </button>

                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                    isInterviewCompleted
                      ? "bg-sky-50 text-sky-700"
                      : isInterviewStarted
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {isInterviewCompleted
                    ? "Completed"
                    : isInterviewStarted
                    ? "Live Interview"
                    : "Waiting"}
                </span>

                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500">
                  {questionNumber || 0}/{totalQuestions || 5}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              {!isInterviewStarted && !currentQuestion ? (
                <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-violet-50 text-violet-600">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <h3 className="text-[30px] font-semibold tracking-tight text-slate-900">
                    Start your mock interview
                  </h3>
                  <p className="mt-3 max-w-2xl text-[15px] leading-7 text-slate-500">
                    The agent will ask interview questions one by one. You can answer below, and after each turn you will get feedback and the next question.
                  </p>
                  <p className="mt-3 text-sm text-slate-400">
                    {speechSupported
                      ? "Agent voice is enabled."
                      : "Agent voice depends on browser support."}
                    {" "}
                    {micSupported
                      ? "You can also answer using your microphone."
                      : "Microphone input is not available in this browser."}
                  </p>
                </div>
              ) : (
                <div className="mx-auto max-w-4xl space-y-5">
                  <div className="rounded-[26px] border border-slate-200 bg-slate-50 px-5 py-4">
                    <div className="mb-2 flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-900 text-white">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Interview Agent
                        </p>
                        <p className="text-xs text-slate-400">
                          Question {questionNumber || 1}
                        </p>
                      </div>
                    </div>

                    <p className="text-[15px] leading-7 text-slate-800">
                      {displayedQuestion || "Preparing your next question..."}
                      {isAgentTyping ? (
                        <span className="ml-1 inline-block animate-pulse text-slate-400">
                          |
                        </span>
                      ) : null}
                    </p>
                  </div>

                  {lastSubmittedAnswer ? (
                    <div className="flex justify-end">
                      <div className="max-w-[78%] rounded-[24px] bg-slate-900 px-5 py-4 text-white">
                        <div className="mb-2 flex items-center gap-2 text-slate-300">
                          <User2 className="h-4 w-4" />
                          <span className="text-xs font-medium uppercase tracking-wide">
                            Your Last Answer
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap text-[15px] leading-7">
                          {lastSubmittedAnswer}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {lastFeedback ? (
                    <div className="flex justify-start">
                      <div className="w-full max-w-3xl rounded-[24px] border border-violet-200 bg-violet-50 px-5 py-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">
                          Agent Feedback
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-[14px] leading-7 text-slate-700">
                          {lastFeedback}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 px-5 py-4">
              <div className="mx-auto max-w-4xl">
                <div className="rounded-[24px] border border-slate-200 bg-white px-3 py-2 shadow-sm">
                  <textarea
                    ref={textareaRef}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    placeholder={
                      !isInterviewStarted
                        ? "Start interview to answer questions..."
                        : isInterviewCompleted
                        ? "Interview completed."
                        : "Type your answer here..."
                    }
                    disabled={!isInterviewStarted || isAgentTyping || isSubmitting || isInterviewCompleted}
                    className="max-h-[96px] min-h-[22px] w-full resize-none bg-transparent px-1 py-0.5 text-[14px] leading-6 text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
                  />

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-xs text-slate-400">
                      {isListening
                        ? "Listening... your microphone transcript is being added to the textarea."
                        : "Speak once or press Enter to submit."}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleMicToggle}
                        disabled={!isInterviewStarted || !micSupported || isSubmitting || isInterviewCompleted || isAgentTyping}
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          isListening
                            ? "border-rose-200 bg-rose-50 text-rose-600"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                        title={isListening ? "Stop mic" : "Start mic"}
                      >
                        <Mic className={`h-4 w-4 ${isListening ? "animate-pulse" : ""}`} />
                      </button>

                      <button
                        onClick={handleSubmitAnswer}
                        disabled={
                          !isInterviewStarted ||
                          !answer.trim() ||
                          isSubmitting ||
                          isAgentTyping ||
                          isInterviewCompleted
                        }
                        className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSubmitting ? (
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[18px] font-semibold text-slate-900">
                    Live Evaluation
                  </h3>
                  <p className="text-sm text-slate-500">
                    The final report will appear after the interview is completed
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {reportCards.map((card) => (
                  <div
                    key={card.key}
                    className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                  >
                    <p className="text-[12px] text-slate-500">{card.label}</p>
                    <p className="mt-2 text-[20px] font-bold text-slate-900">
                      {report[card.key] || "--"}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-violet-100 bg-violet-50 p-4">
                <p className="text-[13px] font-semibold text-slate-900">
                  Final Summary
                </p>
                <p className="mt-2 text-[13px] leading-6 text-slate-700">
                  {report.summary || "The summary will appear here after the interview is finished."}
                </p>
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-[16px] font-semibold text-slate-900">
                Improvement Notes
              </h3>

              <div className="mt-4 space-y-4">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Strengths
                  </p>
                  <div className="space-y-2">
                    {(report.strengths || []).length ? (
                      report.strengths.map((item, index) => (
                        <div
                          key={`strength-${index}`}
                          className="rounded-2xl bg-emerald-50 px-3 py-2 text-sm text-slate-700"
                        >
                          {item}
                        </div>
                      ))
                    ) : (
                      <div className="rounded-2xl bg-slate-50 px-3 py-3 text-sm text-slate-500">
                        No strengths yet.
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
                    Improvements
                  </p>
                  <div className="space-y-2">
                    {(report.improvements || []).length ? (
                      report.improvements.map((item, index) => (
                        <div
                          key={`improvement-${index}`}
                          className="rounded-2xl bg-amber-50 px-3 py-2 text-sm text-slate-700"
                        >
                          {item}
                        </div>
                      ))
                    ) : (
                      <div className="rounded-2xl bg-slate-50 px-3 py-3 text-sm text-slate-500">
                        No improvement notes yet.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
