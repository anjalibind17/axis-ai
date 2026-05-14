import { ArrowLeft, BriefcaseBusiness, CheckCircle2, Star, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../components/common/DashboardLayout";
import { getInterviewReport, getInterviewSession } from "../services/interviewApi";

const score = (value) => Math.max(0, Math.min(100, Number(value) || 0));

export default function InterviewReport() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [session, setSession] = useState(null);

  useEffect(() => {
    Promise.all([getInterviewReport(sessionId), getInterviewSession(sessionId)])
      .then(([reportData, detail]) => {
        setReport(reportData || {});
        setSession(detail.session || null);
      })
      .catch(() => {
        setReport({});
      });
  }, [sessionId]);

  const categoryScores = [
    ["Correctness", report?.categoryScores?.correctness],
    ["Communication", report?.categoryScores?.communicationQuality],
    ["Technical Knowledge", report?.categoryScores?.technicalDepth],
    ["Problem Solving", report?.categoryScores?.clarity],
    ["Confidence", report?.categoryScores?.confidence],
  ];

  const recommendation =
    score(report?.overallScore) >= 85 ? "Strong Hire" :
    score(report?.overallScore) >= 70 ? "Hire" :
    score(report?.overallScore) >= 50 ? "Borderline" : "Reject";

  return (
    <DashboardLayout title="Interview Report">
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,#fff1f7,transparent_34%),linear-gradient(135deg,#f8fafc,#ffffff_45%,#eef6ff)] px-5 py-6">
        <div className="mx-auto max-w-[1200px] space-y-5">
          <button onClick={() => navigate("/interview")} className="inline-flex items-center gap-2 text-sm font-black text-slate-600">
            <ArrowLeft className="h-4 w-4" /> Back to interviews
          </button>

          <section className="rounded-2xl bg-slate-950 p-6 text-white shadow-[0_18px_50px_rgba(15,23,42,0.18)]">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-300">Final Report</p>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black">{session?.role || "Mock Interview"}</h1>
                <p className="mt-2 text-sm text-slate-300">
                  {session?.interviewType || session?.type} - {session?.company || "General"} - {session?.difficulty}
                </p>
              </div>
              <div className="rounded-2xl bg-white px-5 py-3 text-slate-950">
                <p className="text-xs font-black uppercase text-slate-500">Overall</p>
                <p className="text-3xl font-black">{score(report?.overallScore)}/100</p>
              </div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-5">
            {categoryScores.map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-white p-4 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
                <p className="text-sm font-black text-slate-700">{label}</p>
                <p className="mt-2 text-2xl font-black text-slate-950">{score(value)}/100</p>
              </div>
            ))}
          </section>

          <section className="rounded-2xl bg-white p-5 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-black text-slate-950">Hiring Recommendation</h2>
              <span className="rounded-full bg-pink-50 px-4 py-2 text-sm font-black text-pink-600">{recommendation}</span>
            </div>
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">
              {report?.readinessVerdict || report?.summary || "Report is being generated. Please try again in a moment."}
            </p>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <ListCard title="Strengths" icon={CheckCircle2} items={report?.strengths} tone="emerald" />
            <ListCard title="Weaknesses & Mistakes" icon={XCircle} items={[...(report?.weaknesses || []), ...(report?.repeatedMistakes || [])]} tone="rose" />
            <ListCard title="Suggested Improvements" icon={BriefcaseBusiness} items={report?.recommendations} tone="amber" />
            <ListCard title="Best Answer Samples" icon={Star} items={(report?.questionAnalyses || []).map((item) => item.idealAnswer).filter(Boolean)} tone="slate" />
          </section>
        </div>
      </main>
    </DashboardLayout>
  );
}

function ListCard({ title, icon: Icon, items = [], tone }) {
  const toneClass = {
    emerald: "text-emerald-700 bg-emerald-50",
    rose: "text-rose-700 bg-rose-50",
    amber: "text-amber-700 bg-amber-50",
    slate: "text-slate-700 bg-slate-50",
  }[tone];

  return (
    <div className="rounded-2xl bg-white p-5 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
      <h3 className="flex items-center gap-2 text-lg font-black text-slate-950">
        <Icon className="h-5 w-5 text-pink-500" /> {title}
      </h3>
      <div className="mt-4 space-y-2">
        {items.length ? items.slice(0, 6).map((item, index) => (
          <p key={`${title}-${index}`} className={`rounded-xl p-3 text-sm font-semibold leading-6 ${toneClass}`}>{item}</p>
        )) : <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">No data yet.</p>}
      </div>
    </div>
  );
}
