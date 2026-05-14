import React from "react";
import { FileText, Map, MessageSquare, Mic, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const tools = [
  {
    title: "AI Career Q&A Chat",
    subtitle: "Ask career questions",
    button: "Ask Now",
    icon: MessageSquare,
    iconStyle: "bg-fuchsia-50 text-fuchsia-600",
    path: "/chat",
  },
  {
    title: "AI Resume Analyzer",
    subtitle: "Improve your resume",
    button: "Analyze Now",
    icon: FileText,
    iconStyle: "bg-sky-50 text-sky-600",
    path: "/resume",
  },
  {
    title: "Career Roadmap Generator",
    subtitle: "Build your roadmap",
    button: "Generate Now",
    icon: Map,
    iconStyle: "bg-amber-50 text-amber-600",
    path: "/roadmap",
  },
  {
    title: "Interview Preparation",
    subtitle: "Practice interview questions",
    button: "Start Now",
    icon: Mic,
    iconStyle: "bg-emerald-50 text-emerald-600",
    path: "/interview-preparation",
  },
];

export default function ToolsSection() {
  return (
    <section id="tools" className="tools-section">
      <div className="container">
        <div className="tools-panel">
          <div className="d-flex align-items-center gap-2 mb-2">
            <Sparkles size={18} />
            <h2 className="tools-title mb-0">Available AI Tools</h2>
          </div>

          <p className="tools-subtitle">Start building and shape your career</p>

          <div className="row g-3">
            {tools.map((tool) => {
              const Icon = tool.icon;
              return (
                <div key={tool.title} className="col-md-6 col-xl-3">
                  <Link to={tool.path} className="tools-card">
                    <div className={`tools-icon ${tool.iconStyle}`}>
                      <Icon size={24} />
                    </div>
                    <h3>{tool.title}</h3>
                    <p>{tool.subtitle}</p>
                    <span className="tools-button">{tool.button}</span>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
