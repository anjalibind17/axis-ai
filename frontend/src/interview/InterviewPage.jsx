import Editor from "@monaco-editor/react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  Bot,
  Brain,
  CheckCircle2,
  Clock,
  Code2,
  FileText,
  FileUp,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Play,
  Send,
  Sparkles,
  Target,
  TerminalSquare,
  Timer,
  Trash2,
  Trophy,
  Video,
  WandSparkles,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/common/DashboardLayout";
import {
  finishCodingInterview,
  deleteCodingInterview,
  getCodingFollowUp,
  getCodingInterviewHistory,
  runCodingInterviewCode,
  startCodingInterview,
  submitCodingInterview,
} from "../services/codingInterviewApi";
import {
  answerMockInterview,
  deleteMockInterview,
  endMockInterview,
  getMockInterviewHistory,
  startMockInterview,
} from "../services/mockInterviewApi";

const companies = ["Amazon", "Microsoft", "Google", "TCS", "Infosys", "Wipro", "Accenture", "Deloitte", "Custom company"];
const rounds = ["HR Round", "Technical Round", "DSA Round", "System Design", "Aptitude Round", "Behavioral Round"];
const difficulties = ["Easy", "Medium", "Hard"];
const topics = ["Arrays", "Strings", "Trees", "Graphs", "DP", "Sliding Window", "Backtracking", "System Design"];
const languages = [
  { id: "javascript", label: "JavaScript", monaco: "javascript" },
  { id: "python", label: "Python", monaco: "python" },
  { id: "java", label: "Java", monaco: "java" },
  { id: "cpp", label: "C++", monaco: "cpp" },
  { id: "sql", label: "SQL", monaco: "sql" },
];

const defaultMockSetup = {
  company: "Amazon",
  customCompany: "",
  role: "SDE-1",
  round: "Technical Round",
  difficulty: "Medium",
  questionCount: 5,
  mode: "voice",
  jobDescription: "",
};

const defaultCodingSetup = {
  company: "Amazon",
  role: "SDE-1",
  difficulty: "Medium",
  topic: "Arrays",
};

const clamp = (value) => Math.max(0, Math.min(100, Number(value) || 0));

const formatTime = (seconds) => {
  const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
};

function Panel({ children, className = "" }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className={`rounded-2xl border border-white/80 bg-white/82 shadow-[0_18px_48px_rgba(15,23,42,0.07)] backdrop-blur-xl ${className}`}
    >
      {children}
    </motion.section>
  );
}

function ScoreCircle({ label, value, color = "#7c3aed" }) {
  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const safeValue = clamp(value);
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
      <div className="flex items-center gap-3">
        <svg width="74" height="74" viewBox="0 0 74 74" className="-rotate-90">
          <circle cx="37" cy="37" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="7" />
          <motion.circle
            cx="37"
            cy="37"
            r={radius}
            fill="none"
            stroke={color}
            strokeLinecap="round"
            strokeWidth="7"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference - (safeValue / 100) * circumference }}
            transition={{ duration: 0.75, ease: "easeOut" }}
          />
        </svg>
        <div className="-ml-[58px] w-11 text-center text-sm font-black text-slate-950">{Math.round(safeValue)}</div>
        <div className="ml-4 min-w-0">
          <p className="text-sm font-black text-slate-900">{label}</p>
          <p className="text-xs font-bold text-slate-500">out of 100</p>
        </div>
      </div>
    </div>
  );
}

function RoundChip({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-10 rounded-xl px-4 text-sm font-black transition ${
        active
          ? "bg-slate-950 text-white shadow-[0_12px_24px_rgba(15,23,42,0.16)]"
          : "bg-white text-slate-600 shadow-sm hover:-translate-y-0.5 hover:text-slate-950"
      }`}
    >
      {children}
    </button>
  );
}

function InterviewerAvatar({ listening, thinking }) {
  return (
    <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
      <motion.div
        animate={{ scale: listening ? [1, 1.14, 1] : [1, 1.05, 1] }}
        transition={{ duration: listening ? 1.1 : 2.2, repeat: Infinity }}
        className="absolute inset-0 rounded-full bg-violet-200/70"
      />
      <motion.div
        animate={{ rotate: thinking ? 360 : 0 }}
        transition={{ duration: 8, repeat: thinking ? Infinity : 0, ease: "linear" }}
        className="absolute inset-2 rounded-full border border-dashed border-violet-400"
      />
      <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-slate-950 to-violet-700 text-white shadow-xl">
        <Bot className="h-9 w-9" />
      </div>
    </div>
  );
}

function FeedbackCard({ feedback }) {
  if (!feedback) return null;

  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Real-time AI feedback</p>
          <h3 className="mt-1 text-xl font-black text-slate-950">Answer analysis</h3>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
          {Math.round(clamp((feedback.score || 0) * 10))}/100
        </span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <ScoreCircle label="Technical" value={feedback.technicalAccuracyScore} color="#7c3aed" />
        <ScoreCircle label="Confidence" value={feedback.confidenceScore} color="#ec4899" />
        <ScoreCircle label="Communication" value={feedback.communicationScore} color="#06b6d4" />
        <ScoreCircle label="Clarity" value={feedback.clarityScore} color="#10b981" />
        <ScoreCircle label="Grammar" value={feedback.grammarScore} color="#f59e0b" />
      </div>

      <p className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{feedback.feedback}</p>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl bg-sky-50 p-4">
          <h4 className="text-sm font-black text-slate-900">Clarity analysis</h4>
          <p className="mt-2 text-sm leading-6 text-slate-600">{feedback.clarityAnalysis || "Keep the answer structured and concise."}</p>
        </div>
        <div className="rounded-2xl bg-orange-50 p-4">
          <h4 className="text-sm font-black text-slate-900">Grammar feedback</h4>
          <p className="mt-2 text-sm leading-6 text-slate-600">{feedback.grammarFeedback || "Use precise sentences and reduce filler words."}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {[
          ["Strengths", feedback.strengths, CheckCircle2, "text-emerald-600", "bg-emerald-50"],
          ["Mistakes", feedback.mistakes, XCircle, "text-rose-600", "bg-rose-50"],
          ["Improvements", feedback.improvements, Lightbulb, "text-amber-600", "bg-amber-50"],
          ["Confidence tips", feedback.confidenceTips, Brain, "text-violet-600", "bg-violet-50"],
        ].map(([title, items, Icon, iconClass, bgClass]) => (
          <div key={title} className={`rounded-2xl p-4 ${bgClass}`}>
            <h4 className="flex items-center gap-2 text-sm font-black text-slate-900">
              <Icon className={`h-4 w-4 ${iconClass}`} />
              {title}
            </h4>
            <div className="mt-3 space-y-2">
              {(items?.length ? items : ["No major issue detected."]).map((item) => (
                <p key={item} className="text-sm leading-5 text-slate-600">{item}</p>
              ))}
            </div>
          </div>
        ))}
      </div>

      {feedback.idealAnswer ? (
        <div className="mt-4 rounded-2xl border border-violet-100 bg-white p-4">
          <h4 className="text-sm font-black text-slate-950">Ideal sample answer</h4>
          <p className="mt-2 text-sm leading-6 text-slate-600">{feedback.idealAnswer}</p>
        </div>
      ) : null}
    </Panel>
  );
}

function ResultRow({ item, index }) {
  const passed = item.passed === true;
  return (
    <div className="rounded-xl bg-white p-3 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-black text-slate-900">Test Case {index + 1}</p>
        <span className={`rounded-full px-3 py-1 text-xs font-black ${passed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
          {passed ? "Passed" : "Review"}
        </span>
      </div>
      {item.error ? <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{item.error}</pre> : null}
      <div className="mt-2 grid gap-2 text-xs text-slate-600 md:grid-cols-2">
        <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-2">Expected: {item.expectedOutput || "-"}</pre>
        <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-2">Actual: {item.actualOutput || "-"}</pre>
      </div>
    </div>
  );
}

export default function InterviewPage() {
  const navigate = useNavigate();
  const recognitionRef = useRef(null);
  const transcriptRef = useRef("");
  const [view, setView] = useState("setup");
  const [mode, setMode] = useState("mock");
  const [mockSetup, setMockSetup] = useState(defaultMockSetup);
  const [codingSetup, setCodingSetup] = useState(defaultCodingSetup);
  const [resumeFile, setResumeFile] = useState(null);
  const [history, setHistory] = useState([]);
  const [sessionId, setSessionId] = useState("");
  const [question, setQuestion] = useState("");
  const [questionMeta, setQuestionMeta] = useState({ section: "Technical Round", difficulty: "Medium" });
  const [questionNumber, setQuestionNumber] = useState(1);
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [answer, setAnswer] = useState("");
  const [conversation, setConversation] = useState([]);
  const [latestFeedback, setLatestFeedback] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [problem, setProblem] = useState(null);
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState("");
  const [runResults, setRunResults] = useState(null);
  const [codingAnswer, setCodingAnswer] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [running, setRunning] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const selectedLanguage = useMemo(
    () => languages.find((item) => item.id === language) || languages[0],
    [language]
  );

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort?.();
      window.speechSynthesis?.cancel?.();
    };
  }, []);

  useEffect(() => {
    if (view !== "mock-room" && view !== "coding-room") return undefined;
    const timer = window.setInterval(() => setElapsed((current) => current + 1), 1000);
    return () => window.clearInterval(timer);
  }, [view]);

  useEffect(() => {
    loadHistory();
  }, [mode]);

  const loadHistory = async () => {
    try {
      const data = mode === "mock" ? await getMockInterviewHistory() : await getCodingInterviewHistory();
      setHistory(data.sessions || []);
    } catch (_error) {
      setHistory([]);
    }
  };

  const deleteHistoryItem = async (item) => {
    try {
      setDeletingId(item._id);
      setHistory((current) => current.filter((entry) => entry._id !== item._id));
      if (mode === "coding") await deleteCodingInterview(item._id);
      else await deleteMockInterview(item._id);
      await loadHistory();
    } catch (err) {
      setError(err.response?.data?.message || "History item could not be deleted.");
      await loadHistory();
    } finally {
      setDeletingId("");
    }
  };

  const speak = (text) => {
    if (!window.speechSynthesis || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  };

  const startVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Voice mode is not supported in this browser. Please use typing mode.");
      return;
    }

    recognitionRef.current?.abort?.();
    transcriptRef.current = "";
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      let next = "";
      for (let index = 0; index < event.results.length; index += 1) {
        next += `${event.results[index][0].transcript} `;
      }
      transcriptRef.current = next.trim();
      setAnswer(transcriptRef.current);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setError("Voice capture failed. You can continue in typing mode.");
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopVoice = () => {
    recognitionRef.current?.stop?.();
    setListening(false);
  };

  const startMock = async () => {
    try {
      setLoading(true);
      setError("");
      setLatestFeedback(null);
      setConversation([]);
      const payload = new FormData();
      payload.append("company", mockSetup.company === "Custom company" ? mockSetup.customCompany || "Custom company" : mockSetup.company);
      payload.append("role", mockSetup.role);
      payload.append("section", mockSetup.round);
      payload.append("difficulty", mockSetup.difficulty);
      payload.append("questionLimit", mockSetup.questionCount);
      payload.append("jobDescription", mockSetup.jobDescription || "");
      if (resumeFile) payload.append("resume", resumeFile);

      const data = await startMockInterview(payload);
      const firstQuestion = data.nextQuestion || {};
      const text = firstQuestion.question || data.question || "Tell me about yourself.";
      setSessionId(data.sessionId);
      setQuestion(text);
      setQuestionMeta({
        section: firstQuestion.type || firstQuestion.section || data.currentSection || mockSetup.round,
        difficulty: firstQuestion.difficulty || mockSetup.difficulty,
      });
      setQuestionNumber(data.questionNumber || 1);
      setTotalQuestions(data.totalQuestions || Number(mockSetup.questionCount) || 5);
      setAnswer("");
      setElapsed(0);
      setView("mock-room");
      setConversation([{ role: "ai", text }]);
      speak(text);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Mock interview could not be started.");
    } finally {
      setLoading(false);
    }
  };

  const submitMockAnswer = async () => {
    const answerText = answer.trim();
    if (!answerText) {
      setError("Please answer the current question first.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      stopVoice();
      const data = await answerMockInterview({
        sessionId,
        answer: answerText,
        inputMethod: mockSetup.mode === "voice" ? "voice" : "text",
        timeTakenSeconds: elapsed,
      });

      const evaluation = data.evaluation || {};
      setLatestFeedback(evaluation);

      if (data.isCompleted) {
        setConversation((current) => [
          ...current,
          { role: "user", text: answerText },
          { role: "feedback", text: evaluation.feedback || "Final answer evaluated." },
        ]);
        await loadHistory();
        navigate(`/interview/report/${sessionId}`);
        return;
      }

      const nextQuestion = data.nextQuestion || {};
      const nextText = nextQuestion.question || "Can you explain that with a concrete example?";
      setConversation((current) => [
        ...current,
        { role: "user", text: answerText },
        { role: "feedback", text: evaluation.feedback || "Answer evaluated." },
        { role: "ai", text: nextText },
      ]);
      setQuestion(nextText);
      setQuestionMeta({
        section: nextQuestion.type || nextQuestion.section || data.currentSection || mockSetup.round,
        difficulty: nextQuestion.difficulty || data.difficulty || mockSetup.difficulty,
      });
      setQuestionNumber(data.questionNumber || questionNumber + 1);
      setTotalQuestions(data.totalQuestions || totalQuestions);
      setAnswer("");
      speak(nextText);
    } catch (err) {
      setError(err.response?.data?.message || "Answer could not be evaluated.");
    } finally {
      setSubmitting(false);
    }
  };

  const endMock = async () => {
    try {
      setSubmitting(true);
      await endMockInterview(sessionId);
      await loadHistory();
      navigate(`/interview/report/${sessionId}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not end interview.");
    } finally {
      setSubmitting(false);
    }
  };

  const startCoding = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await startCodingInterview(codingSetup);
      setSessionId(data.sessionId);
      setProblem(data.problem);
      setLanguage("javascript");
      setCode(data.problem?.starterCode?.javascript || "");
      setCustomInput(data.problem?.examples?.[0]?.input || "");
      setRunResults(null);
      setCodingAnswer("");
      setFollowUp("Explain your approach and time complexity before submitting.");
      setElapsed(0);
      setView("coding-room");
    } catch (err) {
      setError(err.response?.data?.message || "Coding interview could not be started.");
    } finally {
      setLoading(false);
    }
  };

  const runCode = async () => {
    try {
      setRunning(true);
      setError("");
      const data = await runCodingInterviewCode({ sessionId, code, language, customInput });
      setRunResults(data);
    } catch (err) {
      setError(err.response?.data?.message || "Code could not be executed.");
    } finally {
      setRunning(false);
    }
  };

  const askHint = async () => {
    try {
      setRunning(true);
      const data = await getCodingFollowUp({ sessionId, code, explanationAnswer: codingAnswer });
      setFollowUp(data.question || "Think about edge cases and complexity trade-offs.");
    } catch (err) {
      setError(err.response?.data?.message || "AI hint could not be generated.");
    } finally {
      setRunning(false);
    }
  };

  const submitCode = async () => {
    try {
      setSubmitting(true);
      setError("");
      const data = await submitCodingInterview({
        sessionId,
        code,
        language,
        explanationAnswer: codingAnswer,
      });
      setRunResults(data.runResults);
      await loadHistory();
      navigate(`/interview/coding/report/${data.sessionId}`);
    } catch (err) {
      setError(err.response?.data?.message || "Submission could not be evaluated.");
    } finally {
      setSubmitting(false);
    }
  };

  const finishCoding = async () => {
    try {
      await finishCodingInterview(sessionId);
      setView("setup");
      await loadHistory();
    } catch (_error) {
      setView("setup");
    }
  };

  if (view === "mock-room") {
    return (
      <DashboardLayout title="AI Mock Interview">
        <main className="h-[calc(100vh-78px)] overflow-hidden bg-slate-100 p-3 text-slate-950">
          <div className="grid h-full gap-3 lg:grid-cols-[minmax(360px,42%)_minmax(0,58%)]">
            <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 px-4">
                <button type="button" onClick={() => setView("setup")} className="flex items-center gap-2 text-sm font-black text-slate-500 hover:text-slate-950">
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <span className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 text-xs font-black text-slate-600">
                  <Clock className="h-3.5 w-3.5 text-violet-600" />
                  {formatTime(elapsed)}
                </span>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-black text-violet-700">{mockSetup.company}</span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">{questionMeta.difficulty}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">{questionMeta.section}</span>
                </div>
                <p className="mt-5 text-xs font-black uppercase tracking-[0.14em] text-slate-500">Question {questionNumber} of {totalQuestions}</p>
                <h1 className="mt-2 text-2xl font-black leading-snug tracking-tight">{question}</h1>
                <button type="button" onClick={() => speak(question)} className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-violet-50 px-3 text-xs font-black text-violet-700 transition hover:bg-violet-100">
                  <Bot className="h-4 w-4" />
                  Repeat question
                </button>

                <section className="mt-6">
                  <h2 className="text-sm font-black">Live transcript</h2>
                  <div className="mt-3 space-y-2">
                    {conversation.map((item, index) => (
                      <div key={`${item.role}-${index}`} className={`rounded-xl p-3 ${item.role === "ai" ? "bg-violet-50" : item.role === "feedback" ? "bg-emerald-50" : "bg-slate-50"}`}>
                        <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">{item.role === "ai" ? "AI" : item.role === "feedback" ? "Feedback" : "You"}</p>
                        <p className="mt-1 text-sm leading-6 text-slate-700">{item.text}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </aside>

            <section className="grid min-h-0 grid-rows-[minmax(0,1fr)_300px] gap-3">
              <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 px-4">
                  <h2 className="text-sm font-black">Your Answer</h2>
                  <div className="flex gap-2">
                    <button type="button" onClick={listening ? stopVoice : startVoice} className={`flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-black transition ${listening ? "bg-rose-50 text-rose-700" : "bg-slate-50 text-slate-700 hover:text-violet-700"}`}>
                      {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      {listening ? "Stop" : "Voice"}
                    </button>
                    <button type="button" onClick={submitMockAnswer} disabled={submitting} className="flex h-9 items-center gap-2 rounded-lg bg-slate-950 px-3 text-xs font-black text-white transition hover:bg-slate-800 disabled:opacity-60">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      Submit
                    </button>
                  </div>
                </div>
                <textarea
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder="Type your answer here. Use STAR for HR, examples for projects, and complexity/trade-offs for technical answers."
                  className="min-h-0 flex-1 resize-none bg-white p-5 text-sm leading-7 text-slate-800 outline-none"
                />
                {error ? <p className="border-t border-slate-100 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-700">{error}</p> : null}
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className="flex h-12 items-center justify-between border-b border-slate-100 px-4">
                  <h2 className="text-sm font-black">AI Feedback</h2>
                  <button type="button" onClick={endMock} disabled={submitting} className="h-8 rounded-lg bg-slate-50 px-3 text-xs font-black text-slate-600 transition hover:bg-slate-950 hover:text-white disabled:opacity-60">
                    End report
                  </button>
                </div>
                <div className="h-[calc(100%-48px)] overflow-y-auto p-4">
                  {latestFeedback ? <FeedbackCard feedback={latestFeedback} /> : (
                    <div className="flex h-full min-h-[210px] items-center justify-center rounded-xl bg-slate-50 p-5 text-center text-sm font-bold text-slate-500">
                      Submit an answer to get communication, technical accuracy, confidence, strengths, mistakes, and ideal answer.
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </main>
      </DashboardLayout>
    );
  }

  if (view === "coding-room") {
    return (
      <DashboardLayout title="DSA Coding Arena">
        <main className="h-[calc(100vh-78px)] overflow-hidden bg-slate-100 p-3 text-slate-950">
          <div className="grid h-full gap-3 lg:grid-cols-[minmax(360px,42%)_minmax(0,58%)]">
            <aside className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 px-4">
                <button type="button" onClick={finishCoding} className="flex items-center gap-2 text-sm font-black text-slate-500 hover:text-slate-950">
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <span className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 text-xs font-black text-slate-600">
                  <Timer className="h-3.5 w-3.5 text-violet-600" />
                  {formatTime(elapsed)}
                </span>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-black text-violet-700">{codingSetup.company}</span>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">{codingSetup.difficulty}</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-600">{codingSetup.topic}</span>
                </div>

                <h1 className="mt-5 text-2xl font-black tracking-tight text-slate-950">{problem?.title || "Coding Problem"}</h1>
                <p className="mt-4 text-[15px] leading-7 text-slate-700">{problem?.description}</p>

                {problem?.examples?.length ? (
                  <section className="mt-6">
                    <h2 className="text-sm font-black text-slate-950">Examples</h2>
                    <div className="mt-3 space-y-3">
                      {problem.examples.slice(0, 3).map((item, index) => (
                        <div key={`example-${index}`} className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-500">Example {index + 1}</p>
                          <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-white p-3 text-xs leading-5 text-slate-700">Input: {item.input || "-"}{"\n"}Output: {item.expectedOutput || "-"}</pre>
                          {item.explanation ? <p className="mt-3 text-sm leading-6 text-slate-600">{item.explanation}</p> : null}
                        </div>
                      ))}
                    </div>
                  </section>
                ) : null}

                <section className="mt-6">
                  <h2 className="text-sm font-black text-slate-950">Constraints</h2>
                  <div className="mt-3 space-y-2">
                    {(problem?.constraints?.length ? problem.constraints : ["Use an optimal approach.", "Explain time and space complexity."]).map((item) => (
                      <p key={item} className="rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs font-bold text-slate-700">{item}</p>
                    ))}
                  </div>
                </section>

                <section className="mt-6 rounded-xl border border-amber-100 bg-amber-50 p-4">
                  <h2 className="flex items-center gap-2 text-sm font-black text-slate-950">
                    <Lightbulb className="h-4 w-4 text-amber-600" />
                    AI hint
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-slate-700">{followUp}</p>
                  <button type="button" onClick={askHint} disabled={running} className="mt-4 h-10 rounded-lg bg-white px-4 text-sm font-black text-slate-800 shadow-sm transition hover:bg-slate-950 hover:text-white disabled:opacity-60">
                    Generate hint
                  </button>
                </section>
                {error ? <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{error}</p> : null}
              </div>
            </aside>

            <section className="grid min-h-0 grid-rows-[minmax(0,1fr)_280px] gap-3">
              <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-sm">
                <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/10 px-4">
                  <select
                    value={language}
                    onChange={(event) => {
                      setLanguage(event.target.value);
                      setCode(problem?.starterCode?.[event.target.value] || "");
                    }}
                    className="h-10 rounded-lg border border-white/10 bg-white/10 px-3 text-sm font-black text-white outline-none transition hover:bg-white/15"
                  >
                    {languages.map((item) => <option key={item.id} value={item.id} className="bg-slate-950">{item.label}</option>)}
                  </select>
                  <div className="flex gap-2">
                    <button type="button" onClick={runCode} disabled={running} className="flex h-10 items-center gap-2 rounded-lg bg-white/10 px-4 text-sm font-black text-white transition hover:bg-white/15 disabled:opacity-60">
                      {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                      Run
                    </button>
                    <button type="button" onClick={submitCode} disabled={submitting} className="flex h-10 items-center gap-2 rounded-lg bg-emerald-500 px-4 text-sm font-black text-white transition hover:bg-emerald-600 disabled:opacity-60">
                      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      Submit
                    </button>
                  </div>
                </div>
                <div className="min-h-0 flex-1">
                  <Editor
                    height="100%"
                    theme="vs-dark"
                    language={selectedLanguage.monaco}
                    value={code}
                    onChange={(value) => setCode(value || "")}
                    options={{
                      minimap: { enabled: false },
                      fontSize: 14,
                      lineHeight: 22,
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      padding: { top: 14 },
                    }}
                  />
                </div>
              </div>

              <div className="grid min-h-0 gap-3 overflow-hidden lg:grid-cols-[minmax(280px,38%)_minmax(0,62%)]">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex h-12 items-center border-b border-slate-100 px-4">
                    <h3 className="flex items-center gap-2 text-sm font-black">
                      <TerminalSquare className="h-4 w-4 text-violet-600" />
                      Input and explanation
                    </h3>
                  </div>
                  <div className="grid h-[calc(100%-48px)] grid-rows-2 gap-3 p-3">
                    <textarea value={customInput} onChange={(event) => setCustomInput(event.target.value)} className="min-h-0 w-full resize-none rounded-lg bg-slate-50 p-3 font-mono text-xs outline-none focus:ring-4 focus:ring-violet-50" />
                    <textarea value={codingAnswer} onChange={(event) => setCodingAnswer(event.target.value)} placeholder="Explain approach, complexity, and edge cases..." className="min-h-0 w-full resize-none rounded-lg bg-slate-50 p-3 text-sm outline-none focus:ring-4 focus:ring-violet-50" />
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex h-12 items-center justify-between border-b border-slate-100 px-4">
                    <h3 className="text-sm font-black">Testcases</h3>
                    {runResults ? <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-black text-slate-600">{runResults.passed}/{runResults.total} passed</span> : null}
                  </div>
                  <div className="h-[calc(100%-48px)] overflow-y-auto p-3">
                    <div className="space-y-2">
                      {runResults?.results?.length ? runResults.results.map((item, index) => <ResultRow key={`result-${index}`} item={item} index={index} />) : (
                        <div className="flex h-full min-h-[180px] items-center justify-center rounded-xl bg-slate-50 p-6 text-center text-sm font-bold text-slate-500">
                          Run code to see output, runtime, memory, and test case simulation.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Interview Preparation">
      <main className="min-h-screen bg-[linear-gradient(135deg,#f8fafc,#ffffff_45%,#f5f3ff)] px-4 py-5 text-slate-950 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1460px] space-y-5">
          <section className="rounded-3xl border border-white/80 bg-white/80 p-6 shadow-[0_22px_70px_rgba(15,23,42,0.08)] backdrop-blur-xl">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <button type="button" onClick={() => navigate("/interview-preparation")} className="mb-4 flex items-center gap-2 text-sm font-black text-slate-500 hover:text-slate-950">
                  <ArrowLeft className="h-4 w-4" />
                  Interview dashboard
                </button>
                <div className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-violet-700 shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Interview Simulator
                </div>
                <h1 className="mt-4 max-w-3xl text-3xl font-black tracking-tight md:text-5xl">
                  Practice real interviews with adaptive AI feedback.
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
                  Select a company, round, difficulty, and mode. Upload a resume for project-specific questions or enter the DSA arena with Monaco.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-1">
                {[
                  ["mock", "Mock"],
                  ["coding", "Coding"],
                  ["resume", "Resume"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setMode(value)}
                    className={`h-10 rounded-xl px-4 text-sm font-black transition ${mode === value ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-950"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-[390px_minmax(0,1fr)]">
            <Panel className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white">
                  {mode === "coding" ? <Code2 className="h-5 w-5" /> : mode === "resume" ? <FileUp className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                </span>
                <div>
                  <h2 className="text-xl font-black">{mode === "coding" ? "DSA Coding Arena" : mode === "resume" ? "Resume-Based Interview" : "AI Mock Interview"}</h2>
                  <p className="text-sm text-slate-500">Production-ready practice setup</p>
                </div>
              </div>

              {mode === "coding" ? (
                <div className="mt-5 space-y-4">
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Company</span>
                    <select value={codingSetup.company} onChange={(event) => setCodingSetup((current) => ({ ...current, company: event.target.value }))} className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50">
                      {companies.slice(0, 8).map((company) => <option key={company}>{company}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Topic</span>
                    <select value={codingSetup.topic} onChange={(event) => setCodingSetup((current) => ({ ...current, topic: event.target.value }))} className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50">
                      {topics.map((topic) => <option key={topic}>{topic}</option>)}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Role</span>
                    <input value={codingSetup.role} onChange={(event) => setCodingSetup((current) => ({ ...current, role: event.target.value }))} className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50" />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {difficulties.map((difficulty) => <RoundChip key={difficulty} active={codingSetup.difficulty === difficulty} onClick={() => setCodingSetup((current) => ({ ...current, difficulty }))}>{difficulty}</RoundChip>)}
                  </div>
                  <button type="button" onClick={startCoding} disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 text-sm font-black text-white transition hover:bg-slate-800 disabled:opacity-60">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Code2 className="h-4 w-4" />}
                    Start Coding Arena
                  </button>
                </div>
              ) : mode === "mock" ? (
                <div className="mt-5 space-y-3">
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Company</span>
                    <select value={mockSetup.company} onChange={(event) => setMockSetup((current) => ({ ...current, company: event.target.value }))} className="mt-2 h-10 w-full rounded-xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50">
                      {companies.map((company) => <option key={company}>{company}</option>)}
                    </select>
                  </label>
                  {mockSetup.company === "Custom company" ? (
                    <input value={mockSetup.customCompany} onChange={(event) => setMockSetup((current) => ({ ...current, customCompany: event.target.value }))} placeholder="Enter company name" className="h-10 w-full rounded-xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50" />
                  ) : null}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Role</span>
                      <input value={mockSetup.role} onChange={(event) => setMockSetup((current) => ({ ...current, role: event.target.value }))} className="mt-2 h-10 w-full rounded-xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50" />
                    </label>
                    <label className="block">
                      <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Questions</span>
                      <input type="number" min="1" max="15" value={mockSetup.questionCount} onChange={(event) => setMockSetup((current) => ({ ...current, questionCount: event.target.value }))} className="mt-2 h-10 w-full rounded-xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50" />
                    </label>
                  </div>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Round</span>
                    <select value={mockSetup.round} onChange={(event) => setMockSetup((current) => ({ ...current, round: event.target.value }))} className="mt-2 h-10 w-full rounded-xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50">
                      {rounds.map((round) => <option key={round}>{round}</option>)}
                    </select>
                  </label>
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-1">
                    {difficulties.map((difficulty) => (
                      <button key={difficulty} type="button" onClick={() => setMockSetup((current) => ({ ...current, difficulty }))} className={`h-9 rounded-lg text-xs font-black transition ${mockSetup.difficulty === difficulty ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
                        {difficulty}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-1">
                    {["voice", "typing"].map((nextMode) => (
                      <button key={nextMode} type="button" onClick={() => setMockSetup((current) => ({ ...current, mode: nextMode }))} className={`h-9 rounded-lg text-xs font-black transition ${mockSetup.mode === nextMode ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
                        {nextMode === "voice" ? "Voice" : "Typing"}
                      </button>
                    ))}
                  </div>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Resume PDF/DOCX</span>
                    <input type="file" accept=".pdf,.docx" onChange={(event) => setResumeFile(event.target.files?.[0] || null)} className="mt-2 block w-full rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs font-bold text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-50 file:px-3 file:py-1.5 file:text-xs file:font-black file:text-violet-700" />
                  </label>
                  <textarea value={mockSetup.jobDescription} onChange={(event) => setMockSetup((current) => ({ ...current, jobDescription: event.target.value }))} placeholder="Optional JD or skills..." className="h-20 w-full resize-none rounded-xl border border-slate-100 bg-white p-3 text-sm outline-none focus:ring-4 focus:ring-violet-50" />
                  <button type="button" onClick={startMock} disabled={loading} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 text-sm font-black text-white transition hover:bg-slate-800 disabled:opacity-60">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
                    Start mock interview
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Company</span>
                    <select value={mockSetup.company} onChange={(event) => setMockSetup((current) => ({ ...current, company: event.target.value }))} className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50">
                      {companies.map((company) => <option key={company}>{company}</option>)}
                    </select>
                  </label>
                  {mockSetup.company === "Custom company" ? (
                    <input value={mockSetup.customCompany} onChange={(event) => setMockSetup((current) => ({ ...current, customCompany: event.target.value }))} placeholder="Enter company name" className="h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50" />
                  ) : null}
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Role</span>
                    <input value={mockSetup.role} onChange={(event) => setMockSetup((current) => ({ ...current, role: event.target.value }))} className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Round type</span>
                    <select value={mockSetup.round} onChange={(event) => setMockSetup((current) => ({ ...current, round: event.target.value }))} className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50">
                      {rounds.map((round) => <option key={round}>{round}</option>)}
                    </select>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {difficulties.map((difficulty) => <RoundChip key={difficulty} active={mockSetup.difficulty === difficulty} onClick={() => setMockSetup((current) => ({ ...current, difficulty }))}>{difficulty}</RoundChip>)}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {["voice", "typing"].map((nextMode) => (
                      <RoundChip key={nextMode} active={mockSetup.mode === nextMode} onClick={() => setMockSetup((current) => ({ ...current, mode: nextMode }))}>
                        {nextMode === "voice" ? "Voice mode" : "Typing mode"}
                      </RoundChip>
                    ))}
                  </div>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Questions</span>
                    <input type="number" min="1" max="15" value={mockSetup.questionCount} onChange={(event) => setMockSetup((current) => ({ ...current, questionCount: event.target.value }))} className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none focus:ring-4 focus:ring-violet-50" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Resume PDF/DOCX</span>
                    <input type="file" accept=".pdf,.docx" onChange={(event) => setResumeFile(event.target.files?.[0] || null)} className="mt-2 block w-full rounded-2xl border border-slate-100 bg-white px-3 py-2 text-sm font-bold text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-violet-50 file:px-3 file:py-2 file:text-xs file:font-black file:text-violet-700" />
                  </label>
                  <textarea value={mockSetup.jobDescription} onChange={(event) => setMockSetup((current) => ({ ...current, jobDescription: event.target.value }))} placeholder="Paste job description or target skills..." className="h-24 w-full resize-y rounded-2xl border border-slate-100 bg-white p-3 text-sm outline-none focus:ring-4 focus:ring-violet-50" />
                  <button type="button" onClick={startMock} disabled={loading} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 text-sm font-black text-white shadow-[0_16px_34px_rgba(124,58,237,0.24)] transition hover:-translate-y-0.5 disabled:opacity-60">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <WandSparkles className="h-4 w-4" />}
                    Start AI Interview
                  </button>
                </div>
              )}
              {error ? <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-bold text-rose-700">{error}</p> : null}
            </Panel>

            <section className="space-y-5">
              <div className="grid gap-4 md:grid-cols-4">
                {[
                  ["Real simulation", Video, "Camera-ready room, voice and typing modes."],
                  ["Instant feedback", Activity, "Communication, accuracy, confidence scores."],
                  ["Resume AI", FileText, "Project and skill-based questions from resume."],
                  ["DSA Arena", Code2, "Monaco editor, tests, hints, complexity review."],
                ].map(([title, Icon, text]) => (
                  <Panel key={title} className="p-4">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700"><Icon className="h-5 w-5" /></span>
                    <h3 className="mt-4 text-sm font-black text-slate-950">{title}</h3>
                    <p className="mt-2 text-xs leading-5 text-slate-500">{text}</p>
                  </Panel>
                ))}
              </div>

              <Panel className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Recent practice</p>
                    <h2 className="mt-1 text-xl font-black">Interview history</h2>
                  </div>
                  <span className="rounded-full bg-slate-50 px-3 py-1 text-xs font-black text-slate-600">{history.length} sessions</span>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {history.slice(0, 6).map((item) => (
                    <div key={item._id} className="rounded-xl bg-slate-50 p-3 transition hover:bg-white hover:shadow-md">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => navigate(mode === "coding" ? `/interview/coding/report/${item._id}` : `/interview/report/${item._id}`)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="truncate text-sm font-black text-slate-900">{item.company || "Company"} - {item.section || item.topic || "Round"}</p>
                          <p className="mt-1 text-xs font-bold text-slate-500">{item.role || "Role"} - {item.difficulty || "Medium"}</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHistoryItem(item)}
                          disabled={deletingId === item._id}
                          title="Delete history"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
                        >
                          {deletingId === item._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  ))}
                  {!history.length ? (
                    <div className="rounded-2xl border border-dashed border-violet-100 bg-violet-50/40 p-8 text-center md:col-span-2">
                      <Brain className="mx-auto h-8 w-8 text-violet-700" />
                      <p className="mt-3 text-sm font-black text-slate-800">No sessions yet</p>
                      <p className="mt-1 text-xs text-slate-500">Start your first interview and reports will appear here.</p>
                    </div>
                  ) : null}
                </div>
              </Panel>

              <Panel className="p-5">
                <div className="grid gap-4 lg:grid-cols-3">
                  {[
                    ["Company readiness", "86%", "Based on target company pattern and recent scores."],
                    ["Weak-area heatmap", "Live", "DSA, communication, project depth, and aptitude signals."],
                    ["PDF report", "Ready", "Detailed scorecard, ideal answers, notes, and roadmap."],
                  ].map(([title, value, text]) => (
                    <div key={title} className="rounded-2xl bg-white p-4 shadow-sm">
                      <p className="text-sm font-black text-slate-500">{title}</p>
                      <p className="mt-2 text-3xl font-black text-slate-950">{value}</p>
                      <p className="mt-2 text-xs leading-5 text-slate-500">{text}</p>
                    </div>
                  ))}
                </div>
              </Panel>
            </section>
          </section>
        </div>
      </main>
    </DashboardLayout>
  );
}
