import React from "react";
import './_group.css';
import { CheckCircle, Clock, AlertCircle, Plus, Star, ChevronRight, BarChart2, Keyboard, MessageSquare, Zap, Brain, Users } from "lucide-react";

const rounds = [
  {
    id: 1, label: "Screening Call", date: "Mar 12, 2025", time: "10:00 AM", interviewer: "Sarah Chen",
    status: "Passed", score: 88, notes: "Strong communication skills, confident tone. Highly recommended for next round.",
    tags: ["Communication", "BPO Experience"],
  },
  {
    id: 2, label: "Technical Assessment", date: "Mar 15, 2025", time: "2:00 PM", interviewer: "Automated",
    status: "Passed", score: 92, notes: "Typing speed: 68 WPM / 98% accuracy. Comprehension: 4/5.",
    tags: ["Typing", "Comprehension"],
  },
  {
    id: 3, label: "Panel Interview", date: "Mar 18, 2025", time: "11:00 AM", interviewer: "Mike Johnson + Karen Uy",
    status: "In Progress", score: null, notes: "Interview scheduled. Panel confirmed.",
    tags: ["Behavioral", "Situational"],
  },
  {
    id: 4, label: "Final Interview", date: "TBD", time: "", interviewer: "Hiring Manager",
    status: "Pending", score: null, notes: "",
    tags: [],
  },
];

const assessments = [
  { icon: <Keyboard size={15} />, label: "Typing Test", score: "68 WPM / 98%", status: "Passed", color: "var(--teal-500)", bg: "var(--background-extended-teal-subtle)" },
  { icon: <Brain size={15} />, label: "English Proficiency", score: "B2 — Intermediate", status: "Passed", color: "var(--blue-500)", bg: "var(--background-info-subtle)" },
  { icon: <Zap size={15} />, label: "AVA AI Score", score: "92 / 100", status: "Passed", color: "var(--violet-500)", bg: "var(--background-extended-violet-subtle)" },
];

const statusStyle: Record<string, { bg: string; color: string; icon: React.ReactNode }> = {
  "Passed":      { bg: "var(--background-success-subtle)", color: "var(--text-success-hard)", icon: <CheckCircle size={12} /> },
  "In Progress": { bg: "var(--background-warning-subtle)", color: "var(--text-warning-main)", icon: <Clock size={12} /> },
  "Pending":     { bg: "var(--background-neutral-soft)", color: "var(--text-neutral-main)", icon: <Clock size={12} /> },
  "Failed":      { bg: "var(--background-error-subtle)", color: "var(--text-error-main)", icon: <AlertCircle size={12} /> },
};

function StatusChip({ status }: { status: string }) {
  const s = statusStyle[status] ?? statusStyle["Pending"];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "2px 10px", borderRadius: "var(--border-radius-pill)", background: s.bg, color: s.color, fontSize: "var(--font-size-3)", fontWeight: "var(--font-weight-semi-bold)" }}>
      {s.icon}{status}
    </span>
  );
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 90 ? "var(--green-500)" : score >= 75 ? "var(--teal-500)" : "var(--yellow-500)";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
      <div style={{ flex: 1, height: 6, borderRadius: 3, background: "var(--border-neutral-soft)", overflow: "hidden" }}>
        <div style={{ width: `${score}%`, height: "100%", borderRadius: 3, background: color }} />
      </div>
      <span style={{ fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-bold)", color: "var(--text-primary-main)", minWidth: 28, textAlign: "right" }}>{score}</span>
    </div>
  );
}

export function InterviewTab() {
  return (
    <div style={{ width: "100%", maxWidth: 680, margin: "0 auto", minHeight: "100vh", background: "var(--background-neutral-subtle)", fontFamily: "var(--font-family)", display: "flex", flexDirection: "column" }}>

      {/* ── Header ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-16) var(--spacing-20)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ fontSize: "var(--font-size-7)", fontWeight: "var(--font-weight-bold)", color: "var(--text-primary-main)", margin: 0 }}>Interviews & Assessments</h2>
          <p style={{ fontSize: "var(--font-size-4)", color: "var(--text-neutral-main)", marginTop: 4 }}>Grace Lopez · Application #1024789</p>
        </div>
        <button style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "var(--spacing-8) var(--spacing-16)", background: "var(--background-primary-main)", color: "#fff", border: "none", borderRadius: "var(--border-radius-8)", fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-semi-bold)", cursor: "pointer", fontFamily: "var(--font-family)" }}>
          <Plus size={14} /> Schedule
        </button>
      </div>

      {/* ── Assessment tiles ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-16) var(--spacing-20)" }}>
        <p style={{ fontSize: "var(--font-size-3)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-neutral-main)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "var(--spacing-12)" }}>Assessment Results</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "var(--spacing-12)" }}>
          {assessments.map(a => (
            <div key={a.label} style={{ background: a.bg, borderRadius: "var(--border-radius-8)", padding: "var(--spacing-12)", display: "flex", flexDirection: "column", gap: "var(--spacing-8)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: a.color }}>{a.icon}<span style={{ fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)" }}>{a.label}</span></div>
              <span style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-bold)", color: a.color }}>{a.score}</span>
              <StatusChip status={a.status} />
            </div>
          ))}
        </div>
      </div>

      {/* ── Interview rounds ── */}
      <div style={{ flex: 1, padding: "var(--spacing-16) var(--spacing-20)", display: "flex", flexDirection: "column", gap: "var(--spacing-12)" }}>
        <p style={{ fontSize: "var(--font-size-3)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-neutral-main)", textTransform: "uppercase", letterSpacing: "0.07em" }}>Interview Rounds</p>
        {rounds.map((round, i) => {
          const isActive = round.status === "In Progress";
          const isDone = round.status === "Passed";
          return (
            <div key={round.id} style={{ display: "flex", gap: "var(--spacing-12)" }}>
              {/* connector line */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "var(--font-weight-bold)", fontSize: "var(--font-size-4)", background: isDone ? "var(--background-success-main)" : isActive ? "var(--background-primary-main)" : "var(--background-neutral-soft)", color: isDone || isActive ? "#fff" : "var(--text-neutral-main)", flexShrink: 0 }}>
                  {isDone ? "✓" : round.id}
                </div>
                {i < rounds.length - 1 && <div style={{ width: 2, flex: 1, minHeight: 16, background: isDone ? "var(--background-success-soft)" : "var(--border-neutral-soft)", margin: "4px 0" }} />}
              </div>
              <div style={{ flex: 1, background: "var(--background-paper-main)", borderRadius: "var(--border-radius-8)", border: `1px solid ${isActive ? "var(--border-primary-soft)" : "var(--border-neutral-soft)"}`, padding: "var(--spacing-12) var(--spacing-16)", marginBottom: "var(--spacing-4)" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "var(--spacing-8)" }}>
                  <div>
                    <span style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)" }}>{round.label}</span>
                    <div style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)", marginTop: 3 }}>
                      {round.date}{round.time && ` · ${round.time}`} · {round.interviewer}
                    </div>
                  </div>
                  <StatusChip status={round.status} />
                </div>
                {round.score !== null && <ScoreBar score={round.score} />}
                {round.notes && <p style={{ fontSize: "var(--font-size-4)", color: "var(--text-neutral-main)", marginTop: "var(--spacing-8)", fontStyle: "italic" }}>{round.notes}</p>}
                {round.tags.length > 0 && (
                  <div style={{ display: "flex", gap: 6, marginTop: "var(--spacing-8)", flexWrap: "wrap" }}>
                    {round.tags.map(t => <span key={t} style={{ padding: "2px 8px", borderRadius: "var(--border-radius-pill)", background: "var(--background-neutral-soft)", color: "var(--text-neutral-main)", fontSize: "var(--font-size-3)" }}>{t}</span>)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default InterviewTab;
