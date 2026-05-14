import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  Bell,
  BookOpenCheck,
  Brain,
  BriefcaseBusiness,
  CalendarClock,
  ChevronRight,
  Code2,
  FileUp,
  Flame,
  LineChart,
  Mic,
  Play,
  Radar,
  Sparkles,
  Target,
  Trophy,
  Users,
  Video,
  WandSparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../components/common/DashboardLayout";
import { getCodingInterviewHistory } from "../services/codingInterviewApi";
import { getInterviewPreparationAnalytics } from "../services/interviewApi";
import { getMockInterviewHistory } from "../services/mockInterviewApi";

const companies = ["Amazon", "Microsoft", "Google", "TCS", "Infosys", "Wipro", "Accenture", "Deloitte", "Custom"];
const rounds = ["HR Round", "Technical Round", "DSA Round", "System Design", "Aptitude Round", "Behavioral Round"];
const difficulties = ["Easy", "Medium", "Hard"];

const topicHeatmap = [
  ["Arrays", 84, "bg-emerald-500"],
  ["Strings", 78, "bg-cyan-500"],
  ["Trees", 62, "bg-amber-500"],
  ["Graphs", 54, "bg-rose-500"],
  ["DP", 48, "bg-violet-500"],
  ["System Design", 69, "bg-indigo-500"],
  ["Communication", 74, "bg-sky-500"],
  ["Behavioral", 81, "bg-pink-500"],
];

const roadmap = [
  "Practice one company round daily",
  "Revise weak DSA topics before mock sessions",
  "Record two voice answers for confidence calibration",
  "Review ideal answers and save interview notes",
];

const advancedFeatures = [
  { title: "Battle Mode", icon: Trophy, text: "Compete in timed interview drills." },
  { title: "Peer Mock", icon: Users, text: "Pair practice with structured rubrics." },
  { title: "Flashcards", icon: BookOpenCheck, text: "AI revision cards from weak areas." },
  { title: "Emotion AI", icon: Video, text: "Webcam confidence and posture signals." },
];

const chartColors = ["#7c3aed", "#06b6d4", "#ec4899", "#10b981"];

function clampScore(value, fallback = 72) {
  const score = Number(value);
  if (Number.isNaN(score)) return fallback;
  return Math.max(0, Math.min(100, score > 10 ? score : score * 10));
}

function formatDate(value) {
  if (!value) return "Today";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function GlassCard({ children, className = "" }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className={`rounded-2xl border border-white/80 bg-white/78 shadow-[0_18px_45px_rgba(15,23,42,0.07)] backdrop-blur-xl ${className}`}
    >
      {children}
    </motion.section>
  );
}

function ScoreRing({ value, label, tone = "#7c3aed" }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clampScore(value) / 100) * circumference;

  return (
    <div className="flex items-center gap-3">
      <svg width="86" height="86" viewBox="0 0 86 86" className="-rotate-90">
        <circle cx="43" cy="43" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="8" />
        <motion.circle
          cx="43"
          cy="43"
          r={radius}
          fill="none"
          stroke={tone}
          strokeLinecap="round"
          strokeWidth="8"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
      </svg>
      <div className="-ml-[69px] w-[52px] text-center">
        <p className="text-lg font-black text-slate-950">{Math.round(clampScore(value))}</p>
      </div>
      <div className="ml-4">
        <p className="text-sm font-black text-slate-900">{label}</p>
        <p className="text-xs font-bold text-slate-500">AI readiness signal</p>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-100 bg-white/80 p-4">
      <div className="h-4 w-28 rounded-full bg-slate-100" />
      <div className="mt-4 h-8 w-20 rounded-full bg-slate-100" />
      <div className="mt-4 h-3 w-full rounded-full bg-slate-100" />
    </div>
  );
}

export default function InterviewPreparationDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [mockSessions, setMockSessions] = useState([]);
  const [codingSessions, setCodingSessions] = useState([]);
  const [serverAnalytics, setServerAnalytics] = useState(null);
  const [selection, setSelection] = useState({
    company: "Amazon",
    round: "Technical Round",
    difficulty: "Medium",
    mode: "Voice",
  });

  useEffect(() => {
    let mounted = true;
    async function loadInterviewData() {
      try {
        setLoading(true);
        const [mockData, codingData, analyticsData] = await Promise.all([
          getMockInterviewHistory().catch(() => ({ sessions: [] })),
          getCodingInterviewHistory().catch(() => ({ sessions: [] })),
          getInterviewPreparationAnalytics().catch(() => null),
        ]);
        if (!mounted) return;
        setMockSessions(mockData.sessions || []);
        setCodingSessions(codingData.sessions || []);
        setServerAnalytics(analyticsData);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadInterviewData();
    return () => {
      mounted = false;
    };
  }, []);

  const analytics = useMemo(() => {
    const merged = [
      ...mockSessions.map((item) => ({
        id: item._id,
        type: item.section || item.interviewType || "Mock",
        company: item.company || "Company",
        score: clampScore(item.finalReport?.overallScore ?? item.score ?? item.scores?.at?.(-1), 74),
        date: item.updatedAt || item.createdAt,
        status: item.status,
      })),
      ...codingSessions.map((item) => ({
        id: item._id,
        type: item.topic || "Coding",
        company: item.company || "Company",
        score: clampScore(item.report?.overallScore, 70),
        date: item.completedAt || item.updatedAt || item.createdAt,
        status: item.status,
      })),
    ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

    const completed = merged.filter((item) => item.status === "completed" || item.score);
    const average = completed.length
      ? Math.round(completed.reduce((sum, item) => sum + item.score, 0) / completed.length)
      : 76;

    const trend = (completed.length ? completed : [
      { date: "Mon", score: 62 },
      { date: "Tue", score: 68 },
      { date: "Wed", score: 71 },
      { date: "Thu", score: 77 },
      { date: "Fri", score: 82 },
    ])
      .slice(0, 7)
      .reverse()
      .map((item, index) => ({
        name: item.date?.length <= 3 ? item.date : formatDate(item.date) || `S${index + 1}`,
        score: Math.round(item.score),
      }));

    const serverBreakdown = serverAnalytics?.scoreBreakdown || {};
    const serverTrend = serverAnalytics?.trend?.length
      ? serverAnalytics.trend.map((item) => ({
          name: formatDate(item.date),
          score: Math.round(item.score || 0),
        }))
      : null;
    const serverConfidenceTrend = serverAnalytics?.confidenceTrend?.length
      ? serverAnalytics.confidenceTrend.map((item) => ({
          name: formatDate(item.date),
          score: Math.round(item.score || 0),
        }))
      : null;
    const heatmap = serverAnalytics?.topicHeatmap?.length
      ? serverAnalytics.topicHeatmap.map((item) => ({
          name: item.topic,
          value: item.score,
          attempts: item.attempts,
        }))
      : topicHeatmap.map(([name, value]) => ({ name, value }));

    return {
      merged,
      average: serverAnalytics?.overview?.averageScore || average,
      completedCount: completed.length,
      streak: serverAnalytics?.overview?.dailyStreak || Math.max(3, Math.min(14, completed.length + 3)),
      readiness: serverAnalytics?.overview?.readinessScore || Math.min(98, average + 7),
      communication: serverBreakdown.communication || Math.min(96, average + 3),
      technical: serverBreakdown.technical || Math.max(42, average - 4),
      confidence: serverBreakdown.confidence || Math.min(94, average + 1),
      trend: serverTrend || trend,
      confidenceTrend: serverConfidenceTrend || trend.map((item) => ({ ...item, score: Math.min(100, item.score + 2) })),
      heatmap,
      distribution: [
        { name: "Technical", value: Math.max(20, average - 2) },
        { name: "Communication", value: Math.min(100, average + 3) },
        { name: "Confidence", value: Math.min(100, average + 1) },
        { name: "Aptitude", value: Math.max(30, average - 8) },
      ],
    };
  }, [mockSessions, codingSessions, serverAnalytics]);

  const recent = analytics.merged.slice(0, 4);

  return (
    <DashboardLayout title="Interview Preparation">
      <main className="min-h-screen bg-[linear-gradient(135deg,#f8fafc_0%,#ffffff_45%,#f5f3ff_100%)] px-4 py-5 text-slate-950 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1460px] space-y-5">
          <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="rounded-3xl border border-white/80 bg-white/80 p-6 shadow-[0_22px_70px_rgba(15,23,42,0.08)] backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white px-3 py-1.5 text-xs font-black uppercase tracking-[0.16em] text-violet-700 shadow-sm">
                    <Sparkles className="h-3.5 w-3.5" />
                    Interview Preparation
                  </div>
                  <h1 className="mt-4 max-w-3xl text-3xl font-black tracking-tight text-slate-950 md:text-5xl">
                    Good to see you. Your AI interview cockpit is ready.
                  </h1>
                  <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
                    Practice company rounds, solve DSA problems, upload a resume, and get real-time AI feedback across communication, confidence, and technical depth.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/interview")}
                  className="inline-flex h-12 items-center gap-2 rounded-2xl bg-slate-950 px-5 text-sm font-black text-white shadow-[0_16px_34px_rgba(15,23,42,0.18)] transition hover:-translate-y-0.5 hover:bg-slate-800"
                >
                  <Play className="h-4 w-4" />
                  Start Practice
                </button>
              </div>

              <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {loading ? (
                  Array.from({ length: 4 }).map((_, index) => <SkeletonCard key={index} />)
                ) : (
                  [
                    ["Progress", `${analytics.average}%`, Target, "from interview history"],
                    ["Daily streak", `${analytics.streak} days`, Flame, "keep the rhythm warm"],
                    ["Mock sessions", analytics.completedCount || "0", Mic, "completed practice rounds"],
                    ["Readiness", `${analytics.readiness}%`, Award, selection.company],
                  ].map(([label, value, Icon, hint]) => (
                    <div key={label} className="rounded-2xl border border-slate-100 bg-white/80 p-4 transition hover:-translate-y-1 hover:shadow-lg">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-black text-slate-500">{label}</p>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                          <Icon className="h-5 w-5" />
                        </span>
                      </div>
                      <p className="mt-3 text-2xl font-black text-slate-950">{value}</p>
                      <p className="mt-1 text-xs font-bold text-slate-500">{hint}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <GlassCard className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Next Reminder</p>
                  <h2 className="mt-1 text-xl font-black">Daily challenge</h2>
                </div>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <Bell className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-6 rounded-2xl bg-[linear-gradient(135deg,#eef2ff,#fff1f2)] p-4">
                <p className="text-sm font-black text-slate-900">7:30 PM practice block</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  One {selection.round.toLowerCase()} for {selection.company}, then a 10-minute weak-topic revision.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/interview")}
                className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-black text-slate-900 shadow-sm transition hover:bg-slate-950 hover:text-white"
              >
                Open simulator
                <ChevronRight className="h-4 w-4" />
              </button>
            </GlassCard>
          </section>

          <section className="grid gap-5 xl:grid-cols-[390px_minmax(0,1fr)]">
            <GlassCard className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-950 text-white">
                  <WandSparkles className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-xl font-black">AI Mock Setup</h2>
                  <p className="text-sm text-slate-500">Company, round, difficulty, and mode</p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <label className="block">
                  <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Company</span>
                  <select
                    value={selection.company}
                    onChange={(event) => setSelection((current) => ({ ...current, company: event.target.value }))}
                    className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none transition focus:border-violet-200 focus:ring-4 focus:ring-violet-50"
                  >
                    {companies.map((company) => <option key={company}>{company}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Round Type</span>
                  <select
                    value={selection.round}
                    onChange={(event) => setSelection((current) => ({ ...current, round: event.target.value }))}
                    className="mt-2 h-11 w-full rounded-2xl border border-slate-100 bg-white px-3 text-sm font-bold outline-none transition focus:border-violet-200 focus:ring-4 focus:ring-violet-50"
                  >
                    {rounds.map((round) => <option key={round}>{round}</option>)}
                  </select>
                </label>
                <div>
                  <span className="text-xs font-black uppercase tracking-[0.14em] text-slate-500">Difficulty</span>
                  <div className="mt-2 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-1">
                    {difficulties.map((difficulty) => (
                      <button
                        key={difficulty}
                        type="button"
                        onClick={() => setSelection((current) => ({ ...current, difficulty }))}
                        className={`h-10 rounded-xl text-sm font-black transition ${
                          selection.difficulty === difficulty ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        {difficulty}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {["Voice", "Typing"].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSelection((current) => ({ ...current, mode }))}
                      className={`flex h-11 items-center justify-center gap-2 rounded-2xl text-sm font-black transition ${
                        selection.mode === mode ? "bg-slate-950 text-white" : "bg-white text-slate-700 shadow-sm hover:bg-slate-50"
                      }`}
                    >
                      {mode === "Voice" ? <Mic className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}
                      {mode}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/interview")}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-500 text-sm font-black text-white shadow-[0_16px_34px_rgba(124,58,237,0.24)] transition hover:-translate-y-0.5"
                >
                  <Brain className="h-4 w-4" />
                  Launch AI Interview
                </button>
              </div>
            </GlassCard>

            <div className="grid gap-5 lg:grid-cols-2">
              <GlassCard className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Performance</p>
                    <h2 className="mt-1 text-xl font-black">Interview scores trend</h2>
                  </div>
                  <LineChart className="h-5 w-5 text-violet-600" />
                </div>
                <div className="mt-5 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.trend}>
                      <defs>
                        <linearGradient id="scoreGradient" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                      <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                      <Tooltip />
                      <Area type="monotone" dataKey="score" stroke="#7c3aed" strokeWidth={3} fill="url(#scoreGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </GlassCard>

              <GlassCard className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Score Mix</p>
                    <h2 className="mt-1 text-xl font-black">AI feedback signals</h2>
                  </div>
                  <Radar className="h-5 w-5 text-violet-600" />
                </div>
                <div className="mt-4 grid gap-4 md:grid-cols-[1fr_180px]">
                  <div className="space-y-3">
                    <ScoreRing value={analytics.communication} label="Communication" tone="#06b6d4" />
                    <ScoreRing value={analytics.technical} label="Technical Accuracy" tone="#7c3aed" />
                    <ScoreRing value={analytics.confidence} label="Confidence" tone="#ec4899" />
                  </div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics.confidenceTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                        <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                        <Tooltip />
                        <Area type="monotone" dataKey="score" stroke="#ec4899" strokeWidth={3} fill="#fce7f3" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </GlassCard>
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
            <GlassCard className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">DSA Arena</p>
                  <h2 className="mt-1 text-xl font-black">Coding interview practice</h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/interview")}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-black text-white transition hover:bg-slate-800"
                >
                  <Code2 className="h-4 w-4" />
                  Open Monaco Arena
                </button>
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-3">
                {["Company tagged questions", "AI hints + complexity", "Runtime and memory view"].map((item, index) => (
                  <div key={item} className="rounded-2xl bg-slate-50 p-4">
                    <div className="mb-4 h-2 w-12 rounded-full" style={{ backgroundColor: chartColors[index] }} />
                    <p className="text-sm font-black text-slate-900">{item}</p>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Arrays, strings, trees, graphs, DP, sliding window, and backtracking drills.
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-5 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.heatmap}>
                    <CartesianGrid vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                      {analytics.heatmap.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
                  <FileUp className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-xl font-black">Resume-Based Interview</h2>
                  <p className="text-sm text-slate-500">Personalized project questions</p>
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-dashed border-violet-200 bg-violet-50/50 p-5 text-center">
                <FileUp className="mx-auto h-7 w-7 text-violet-700" />
                <p className="mt-3 text-sm font-black text-slate-900">Upload PDF or DOCX in the simulator</p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Axis AI extracts skills, projects, stack choices, and weak areas before generating MERN, auth, database, and HR questions.
                </p>
              </div>
              <div className="mt-4 space-y-2">
                {roadmap.map((item) => (
                  <div key={item} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-500" />
                    <p className="text-sm font-bold text-slate-700">{item}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </section>

          <section className="grid gap-5 xl:grid-cols-[390px_minmax(0,1fr)]">
            <GlassCard className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Recent</p>
                  <h2 className="mt-1 text-xl font-black">Mock interviews</h2>
                </div>
                <CalendarClock className="h-5 w-5 text-violet-600" />
              </div>
              <div className="mt-4 space-y-3">
                {recent.length ? recent.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate("/interview")}
                    className="w-full rounded-2xl bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-black text-slate-900">{item.company} - {item.type}</p>
                        <p className="mt-1 text-xs font-bold text-slate-500">{formatDate(item.date)}</p>
                      </div>
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">{Math.round(item.score)}</span>
                    </div>
                  </button>
                )) : (
                  <div className="rounded-2xl bg-white p-6 text-center text-sm font-bold text-slate-500 shadow-sm">
                    Start a mock interview and your reports will appear here.
                  </div>
                )}
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-600">Advanced</p>
                  <h2 className="mt-1 text-xl font-black">Smart interview growth system</h2>
                </div>
                <BriefcaseBusiness className="h-5 w-5 text-violet-600" />
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-4">
                {advancedFeatures.map(({ title, icon: Icon, text }) => (
                  <div key={title} className="rounded-2xl bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-50 text-violet-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    <p className="mt-4 text-sm font-black text-slate-900">{title}</p>
                    <p className="mt-2 text-xs leading-5 text-slate-500">{text}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl bg-[linear-gradient(135deg,#ecfeff,#f8fafc)] p-4">
                  <p className="text-sm font-black text-slate-900">PDF feedback reports</p>
                  <p className="mt-2 text-xs leading-5 text-slate-500">Export interview notes, sample answers, score trends, and improvement plans.</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#fff7ed,#f8fafc)] p-4">
                  <p className="text-sm font-black text-slate-900">Smart revision planner</p>
                  <p className="mt-2 text-xs leading-5 text-slate-500">Daily challenges adapt to weak topics, target companies, and confidence history.</p>
                </div>
              </div>
            </GlassCard>
          </section>
        </div>
      </main>
    </DashboardLayout>
  );
}
