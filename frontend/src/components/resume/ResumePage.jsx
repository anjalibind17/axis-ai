import { useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChevronRight,
  FileText,
  Loader2,
  MoreHorizontal,
  Upload,
} from "lucide-react";
import DashboardLayout from "../common/DashboardLayout";
import api from "../../services/api";

const shortenText = (text, maxLength = 110) => {
  if (!text) return "";
  const cleaned = String(text).replace(/\s+/g, " ").trim();
  return cleaned.length > maxLength
    ? `${cleaned.slice(0, maxLength - 3).trim()}...`
    : cleaned;
};

const getScoreTone = (score) => {
  if (score >= 80) return "text-emerald-600 bg-emerald-50";
  if (score >= 55) return "text-amber-600 bg-amber-50";
  return "text-rose-600 bg-rose-50";
};

const getStatusText = (score) => {
  if (score >= 80) return "Strong Match";
  if (score >= 55) return "Needs Tuning";
  return "Needs Work";
};

function ScorePill({ score }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));

  return (
    <div className={`rounded-full px-3 py-1.5 text-xs font-black ${getScoreTone(safeScore)}`}>
      {safeScore}/100
    </div>
  );
}

function FieldShell({ label, icon, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label className="flex items-center gap-2 text-xs font-black text-slate-700">
        {icon}
        {label}
      </label>
      {children}
    </div>
  );
}

function ReportCard({ report, onDelete, deleting }) {
  const score = Math.max(0, Math.min(100, Number(report.score) || 0));
  const breakdown = report.atsBreakdown || {};
  const jobMatchScore = report.jobMatch?.score ?? score;
  const matchedKeywords = report.presentSkills || report.matchedKeywords || [];
  const missingKeywords = report.keywordGaps || report.missingKeywords || [];
  const improvements = report.improvements?.length
    ? report.improvements.map((item) =>
        typeof item === "string" ? item : item.suggestion
      )
    : report.suggestions || [];

  const metrics = [
    ["ATS", score],
    ["Keywords", breakdown.keywords ?? score],
    ["Structure", breakdown.formatting ?? score],
    ["Readability", breakdown.readability ?? score],
    ["Job Match", jobMatchScore],
  ];

  return (
    <article className="rounded-2xl bg-white p-4 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-black text-slate-950">
              {report.fileName || "Resume report"}
            </h2>
            <ScorePill score={score} />
          </div>
          <p className="mt-1.5 text-xs font-bold text-slate-500">
            {report.companyName ? `${report.companyName} - ` : ""}
            {report.targetRole || "General review"}
          </p>
          <p className="mt-2 max-w-4xl text-xs leading-5 text-slate-600">
            {shortenText(
              report.overallSummary ||
                report.jobMatch?.verdict ||
                report.atsSummary ||
                "AI-generated ATS report with role-based feedback.",
              240
            )}
          </p>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => onDelete(report._id)}
            disabled={deleting}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Delete report"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MoreHorizontal className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        {metrics.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] font-black uppercase tracking-[0.08em] text-slate-500">
              {label}
            </p>
            <p className={`mt-1.5 text-xl font-black ${getScoreTone(Number(value)).split(" ")[0]}`}>
              {Math.max(0, Math.min(100, Number(value) || 0))}%
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl bg-emerald-50 p-3.5">
          <h3 className="flex items-center gap-2 text-xs font-black text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Good Points
          </h3>
          <ul className="mt-2.5 space-y-2 text-xs text-emerald-900">
            {(report.strengths || report.jobMatch?.strengths || [])
              .slice(0, 5)
              .map((item, index) => (
                <li key={`strength-${index}`} className="rounded-lg bg-white/75 px-3 py-2">
                  {shortenText(item, 150)}
                </li>
              ))}
            {!(report.strengths || []).length ? (
              <li className="rounded-lg bg-white/75 px-3 py-2">No strengths found yet.</li>
            ) : null}
          </ul>
        </div>

        <div className="rounded-xl bg-amber-50 p-3.5">
          <h3 className="flex items-center gap-2 text-xs font-black text-amber-800">
            <ChevronRight className="h-3.5 w-3.5" />
            Improve
          </h3>
          <ul className="mt-2.5 space-y-2 text-xs text-amber-950">
            {improvements.slice(0, 5).map((item, index) => (
              <li key={`improvement-${index}`} className="rounded-lg bg-white/75 px-3 py-2">
                {shortenText(item, 160)}
              </li>
            ))}
            {!improvements.length ? (
              <li className="rounded-lg bg-white/75 px-3 py-2">No suggestions found yet.</li>
            ) : null}
          </ul>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-3.5">
          <h3 className="text-xs font-black text-slate-900">Matched Keywords</h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {matchedKeywords.slice(0, 10).map((keyword) => (
              <span
                key={`matched-${keyword}`}
                className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700"
              >
                {keyword}
              </span>
            ))}
            {!matchedKeywords.length ? (
              <span className="text-xs text-slate-500">No matched keywords found.</span>
            ) : null}
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3.5">
          <h3 className="text-xs font-black text-slate-900">Missing Keywords</h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {missingKeywords.slice(0, 10).map((keyword) => (
              <span
                key={`missing-${keyword}`}
                className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-700"
              >
                {keyword}
              </span>
            ))}
            {!missingKeywords.length ? (
              <span className="text-xs text-slate-500">No missing keywords found.</span>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ResumePage() {
  const [companyName, setCompanyName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [file, setFile] = useState(null);
  const [reports, setReports] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const latestReport = useMemo(() => reports[0], [reports]);

  const loadReports = async () => {
    try {
      const res = await api.get("/resume/reports");
      setReports(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const analyzeResume = async (event) => {
    event.preventDefault();

    if (!file) {
      setErrorMessage("Please upload your resume first.");
      return;
    }

    try {
      setIsProcessing(true);
      setErrorMessage("");

      setStatusText("Uploading the file...");
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("companyName", companyName);
      formData.append("targetRole", jobTitle);
      formData.append("jobTitle", jobTitle);
      formData.append("jobDescription", jobDescription);

      setStatusText("Preparing data...");
      await new Promise((resolve) => setTimeout(resolve, 250));

      setStatusText("Analyzing...");
      await api.post("/resume/reports", formData);

      setStatusText("Analysis complete, refreshing...");
      setFile(null);
      await loadReports();
    } catch (error) {
      console.error("Analyze error:", error.response?.data || error.message || error);
      setErrorMessage(error.response?.data?.message || "Analyze failed. Please try again.");
    } finally {
      setIsProcessing(false);
      setStatusText("");
    }
  };

  const deleteReport = async (reportId) => {
    try {
      setDeletingId(reportId);
      await api.delete(`/resume/reports/${reportId}`);
      await loadReports();
    } catch (error) {
      console.error("Delete report error:", error);
      setErrorMessage(error.response?.data?.message || "Delete failed. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardLayout title="Resume Analyzer">
      <main className="min-h-screen w-screen bg-[linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)]">
        <div className="w-full space-y-6 px-5 py-6 lg:px-8">
          {errorMessage ? (
            <div className="rounded-2xl bg-rose-50 px-5 py-3 text-sm font-bold text-rose-700 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
              {errorMessage}
            </div>
          ) : null}

          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
              Resume Optimization & ATS Insights
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm font-medium leading-6 text-slate-600">
              Analyze your resume against a target role to identify ATS readiness,
              keyword gaps, and practical improvements.
            </p>
          </div>

          <section className="grid items-stretch gap-5 xl:grid-cols-[0.95fr_1.05fr]">
            <div className="h-full w-full">

              {isProcessing ? (
                <div className="flex h-full flex-col items-center justify-center rounded-2xl bg-white p-5 text-center shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-50 text-pink-500">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                  <h2 className="mt-4 text-lg font-black text-slate-950">
                    {statusText || "Analyzing..."}
                  </h2>
                  <p className="mt-1.5 text-xs font-medium text-slate-500">
                    Your latest report will appear below once the analysis completes.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={analyzeResume}
                  className="h-full rounded-2xl bg-white p-4 shadow-[0_12px_34px_rgba(15,23,42,0.08)]"
                >
                  <div className="grid gap-3 lg:grid-cols-2">
                    <FieldShell
                      label="Company Name"
                      icon={<Building2 className="h-4 w-4 text-slate-400" />}
                    >
                      <input
                        type="text"
                        value={companyName}
                        onChange={(event) => setCompanyName(event.target.value)}
                        placeholder="Company Name"
                        className="h-10 rounded-xl bg-slate-50 px-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-pink-100"
                      />
                    </FieldShell>

                    <FieldShell
                      label="Job Title"
                      icon={<BriefcaseBusiness className="h-4 w-4 text-slate-400" />}
                    >
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(event) => setJobTitle(event.target.value)}
                        placeholder="Job Title"
                        className="h-10 rounded-xl bg-slate-50 px-3 text-sm font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-pink-100"
                      />
                    </FieldShell>
                  </div>

                  <div className="mt-3">
                    <FieldShell
                      label="Job Description"
                      icon={<FileText className="h-4 w-4 text-slate-400" />}
                    >
                      <textarea
                        rows={4}
                        value={jobDescription}
                        onChange={(event) => setJobDescription(event.target.value)}
                        placeholder="Job Description"
                        className="min-h-[88px] resize-y rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-medium leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-pink-100"
                      />
                    </FieldShell>
                  </div>

                  <div className="mt-3">
                    <FieldShell
                      label="Upload Resume"
                      icon={<Upload className="h-4 w-4 text-slate-400" />}
                    >
                      <label className="flex min-h-[62px] cursor-pointer items-center gap-3 rounded-xl border border-dashed border-pink-200 bg-pink-50/50 px-3 py-2.5 transition hover:bg-pink-50">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-pink-500 shadow-sm">
                          <Upload className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-slate-900">
                            {file ? file.name : "Choose your resume"}
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-slate-500">
                            Supported: PDF, DOCX, TXT
                          </p>
                        </div>
                        <input
                          type="file"
                          accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          className="hidden"
                          onChange={(event) => setFile(event.target.files?.[0] || null)}
                        />
                      </label>
                    </FieldShell>
                  </div>

                  <button
                    type="submit"
                    disabled={!file || isProcessing}
                    className="mt-3 flex h-10 w-full items-center justify-center rounded-xl bg-gradient-to-r from-pink-500 to-fuchsia-500 px-5 text-sm font-black text-white shadow-sm transition hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Analyze Resume
                  </button>
                </form>
              )}
            </div>

            <aside className="h-full w-full rounded-2xl bg-white p-4 shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-black text-slate-500">Latest Result</p>
                  <h2 className="mt-1 text-xl font-black text-slate-950">
                    {latestReport ? getStatusText(latestReport.score) : "Waiting for upload"}
                  </h2>
                </div>
                <ScorePill score={latestReport?.score || 0} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {[
                  ["ATS", latestReport?.score || 0],
                  ["Keywords", latestReport?.atsBreakdown?.keywords || 0],
                  ["Structure", latestReport?.atsBreakdown?.formatting || 0],
                  ["Job Match", latestReport?.jobMatch?.score || latestReport?.score || 0],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-black text-slate-500">{label}</p>
                    <p className={`mt-1.5 text-xl font-black ${getScoreTone(value).split(" ")[0]}`}>
                      {Math.max(0, Math.min(100, Number(value) || 0))}%
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-4 rounded-xl bg-slate-50 px-3 py-3 text-xs font-medium leading-5 text-slate-600">
                {latestReport
                  ? shortenText(
                      latestReport.overallSummary ||
                        latestReport.jobMatch?.note ||
                        latestReport.atsSummary,
                      220
                    )
                  : "Upload a resume with job details to generate a role-specific report."}
              </p>
            </aside>
          </section>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-pink-600">
                  Resume Reports
                </p>
                <h2 className="mt-1 text-lg font-black text-slate-950">
                  Analysis History
                </h2>
              </div>
              <span className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-slate-700 shadow-sm">
                Reports {reports.length}
              </span>
            </div>

            {reports.length ? (
              reports.map((report) => (
                <ReportCard
                  key={report._id}
                  report={report}
                  onDelete={deleteReport}
                  deleting={deletingId === report._id}
                />
              ))
            ) : (
              <div className="rounded-2xl bg-white p-8 text-center shadow-[0_12px_34px_rgba(15,23,42,0.08)]">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-50 text-pink-500">
                  <FileText className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-xl font-black text-slate-950">
                  No resumes found. Upload your first resume to get feedback.
                </h2>
              </div>
            )}
          </section>
        </div>
      </main>
    </DashboardLayout>
  );
}
