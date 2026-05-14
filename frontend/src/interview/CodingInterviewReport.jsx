import { ArrowLeft, CheckCircle2, Code2, Target, TerminalSquare, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../components/common/DashboardLayout";
import { getCodingInterviewReport } from "../services/codingInterviewApi";

const score = (value) => Math.max(0, Math.min(100, Number(value) || 0));

function Metric({ label, value }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
      <p className="text-sm font-black text-slate-600">{label}</p>
      <p className="mt-2 text-3xl font-black text-slate-950">{score(value)}/100</p>
    </div>
  );
}

function ListCard({ title, items = [], tone = "slate" }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-800",
    rose: "bg-rose-50 text-rose-800",
    amber: "bg-amber-50 text-amber-900",
    slate: "bg-slate-50 text-slate-700",
  };
  return (
    <div className="rounded-2xl bg-white p-5 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
      <h3 className="text-lg font-black text-slate-950">{title}</h3>
      <div className="mt-4 space-y-2">
        {items.length ? items.map((item, index) => (
          <p key={`${title}-${index}`} className={`rounded-xl p-3 text-sm font-semibold leading-6 ${tones[tone]}`}>{item}</p>
        )) : <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No data available.</p>}
      </div>
    </div>
  );
}

export default function CodingInterviewReport() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    getCodingInterviewReport(sessionId).then(setDetail).catch(() => setDetail({}));
  }, [sessionId]);

  const session = detail?.session || {};
  const report = detail?.report || {};
  const feedback = report.feedback || detail?.evaluation || {};
  const runResults = report.runResults || session.runResults || {};

  return (
    <DashboardLayout title="Coding Interview Report">
      <main className="min-h-screen bg-[linear-gradient(135deg,#f8fafc,#ffffff_45%,#f4f0ff)] px-5 py-6 text-slate-950">
        <div className="mx-auto max-w-[1300px] space-y-5">
          <button onClick={() => navigate("/interview")} className="inline-flex items-center gap-2 text-sm font-black text-slate-600">
            <ArrowLeft className="h-4 w-4" /> Back to interviews
          </button>

          <section className="rounded-2xl bg-slate-950 p-6 text-white shadow-[0_18px_50px_rgba(15,23,42,0.18)]">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-violet-300">Final Coding Report</p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black">{session.problem?.title || "Coding Interview"}</h1>
                <p className="mt-2 text-sm text-slate-300">{session.company} - {session.role} - {session.topic} - {session.difficulty}</p>
              </div>
              <div className="rounded-2xl bg-white px-5 py-3 text-slate-950">
                <p className="text-xs font-black uppercase text-slate-500">Overall</p>
                <p className="text-3xl font-black">{score(report.overallScore)}/100</p>
              </div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-4">
            <Metric label="Coding Score" value={report.codingScore} />
            <Metric label="Communication" value={report.communicationScore} />
            <Metric label="Problem Solving" value={report.problemSolvingScore} />
            <Metric label="Code Quality" value={feedback.codeQuality} />
          </section>

          <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="rounded-2xl bg-white p-5 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
              <h2 className="flex items-center gap-2 text-xl font-black">
                <TerminalSquare className="h-5 w-5 text-violet-600" />
                Test Case Results
              </h2>
              <p className="mt-2 text-sm font-bold text-slate-500">
                {runResults.passed || 0}/{runResults.total || 0} test cases passed
              </p>
              <div className="mt-4 space-y-3">
                {(runResults.results || []).map((item, index) => (
                  <div key={`test-${index}`} className="rounded-xl bg-slate-50 p-3">
                    <p className="flex items-center gap-2 text-sm font-black">
                      {item.passed ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-rose-500" />}
                      Test Case {index + 1}: {item.passed ? "Passed" : "Failed"}
                    </p>
                    {item.error ? <pre className="mt-2 whitespace-pre-wrap text-xs text-rose-700">{item.error}</pre> : null}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <ListCard title="Strengths" items={feedback.strengths} tone="emerald" />
              <ListCard title="Weak Areas" items={feedback.weaknesses} tone="rose" />
            </div>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
              <h2 className="flex items-center gap-2 text-xl font-black">
                <Target className="h-5 w-5 text-violet-600" />
                Ideal Approach
              </h2>
              <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">
                {feedback.idealApproach || report.idealSolution || "No ideal approach generated."}
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <p className="rounded-xl bg-slate-50 p-3 text-sm font-bold text-slate-700">Time: {feedback.timeComplexity || "-"}</p>
                <p className="rounded-xl bg-slate-50 p-3 text-sm font-bold text-slate-700">Space: {feedback.spaceComplexity || "-"}</p>
              </div>
            </div>
            <ListCard title="Improvement Roadmap" items={report.improvementRoadmap || feedback.improvements} tone="amber" />
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
            <h2 className="flex items-center gap-2 text-xl font-black">
              <Code2 className="h-5 w-5 text-violet-600" />
              Submitted Code
            </h2>
            <pre className="mt-4 max-h-[420px] overflow-auto rounded-2xl bg-slate-950 p-4 text-sm leading-6 text-emerald-100">
              {session.code || "No code submitted."}
            </pre>
          </section>
        </div>
      </main>
    </DashboardLayout>
  );
}
