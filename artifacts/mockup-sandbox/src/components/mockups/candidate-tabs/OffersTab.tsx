import React, { useState } from "react";
import './_group.css';
import { Shield, CheckCircle, Clock, Eye, FileText, User, AlertCircle, DollarSign, Calendar, MapPin, ChevronDown, ChevronUp, Building2, Briefcase } from "lucide-react";

type Stage = "Draft" | "Approval" | "Sent" | "Accepted" | "BGC" | "Complete";

const stageFlow: Stage[] = ["Draft", "Approval", "Sent", "Accepted", "BGC", "Complete"];

const currentStage: Stage = "BGC";
const stageIdx = stageFlow.indexOf(currentStage);

const stageIcons: Record<Stage, React.ReactNode> = {
  Draft:    <FileText size={15} />,
  Approval: <User size={15} />,
  Sent:     <Eye size={15} />,
  Accepted: <CheckCircle size={15} />,
  BGC:      <Shield size={15} />,
  Complete: <CheckCircle size={15} />,
};

const stageDesc: Record<Stage, string> = {
  Draft:    "Offer created, pending review",
  Approval: "3 of 3 approvers signed off",
  Sent:     "Emailed to candidate Mar 22",
  Accepted: "Candidate accepted Mar 23",
  BGC:      "Background check in progress",
  Complete: "All checks cleared",
};

const bgcChecks = [
  { label: "Criminal Record",    status: "Clear",   detail: "No records found." },
  { label: "Employment History", status: "Clear",   detail: "Verified 3 prior employers." },
  { label: "Education",         status: "Pending", detail: "Awaiting transcript from university." },
  { label: "Credit Check",      status: "Clear",   detail: "No adverse findings." },
  { label: "Reference Check",   status: "Pending", detail: "2 of 3 references completed." },
];

const approvers = [
  { name: "Liza Cruz",       title: "HR Manager",       date: "Mar 20", status: "approved" },
  { name: "Ramon Dela Cruz", title: "Operations Head",  date: "Mar 21", status: "approved" },
  { name: "Victor Tan",      title: "Finance Director", date: "Mar 22", status: "approved" },
];

const compRows = [
  { component: "Base Salary",        amount: "PHP 28,000", payout: "Semi-monthly" },
  { component: "Transportation Allow.", amount: "PHP 1,200",  payout: "Monthly" },
  { component: "Rice Allowance",     amount: "PHP 1,500",  payout: "Monthly" },
];

export function OffersTab() {
  const [offerOpen, setOfferOpen] = useState(true);

  return (
    <div style={{ width: "100%", maxWidth: 680, margin: "0 auto", minHeight: "100vh", background: "var(--background-neutral-subtle)", fontFamily: "var(--font-family)", display: "flex", flexDirection: "column" }}>

      {/* ── Header ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-16) var(--spacing-20)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ fontSize: "var(--font-size-7)", fontWeight: "var(--font-weight-bold)", color: "var(--text-primary-main)", margin: 0 }}>Offers & Background Check</h2>
          <p style={{ fontSize: "var(--font-size-4)", color: "var(--text-neutral-main)", marginTop: 4 }}>Grace Lopez · OFR-2026-1001</p>
        </div>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 14px", borderRadius: "var(--border-radius-pill)", background: "var(--background-warning-subtle)", color: "var(--text-warning-main)", fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-semi-bold)" }}>
          <Clock size={13} /> BGC In Progress
        </span>
      </div>

      {/* ── Stage stepper ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-16) var(--spacing-20)" }}>
        <div style={{ display: "flex", alignItems: "flex-start" }}>
          {stageFlow.map((stage, i) => {
            const done = i < stageIdx;
            const current = i === stageIdx;
            const future = i > stageIdx;
            return (
              <React.Fragment key={stage}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flex: "0 0 auto" }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: done ? "var(--background-success-main)" : current ? "var(--background-primary-main)" : "var(--background-neutral-soft)", color: done || current ? "#fff" : "var(--text-neutral-main)", boxShadow: current ? "0 0 0 4px var(--background-primary-soft)" : "none" }}>
                    {done ? <CheckCircle size={16} /> : stageIcons[stage]}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, textAlign: "center" }}>
                    <span style={{ fontSize: "var(--font-size-3)", fontWeight: current ? "var(--font-weight-bold)" : "var(--font-weight-medium)", color: done ? "var(--text-success-main)" : current ? "var(--text-primary-main)" : "var(--text-neutral-main)" }}>{stage}</span>
                    {current && <span style={{ fontSize: "11px", color: "var(--text-neutral-main)", maxWidth: 80, lineHeight: 1.3 }}>{stageDesc[stage]}</span>}
                  </div>
                </div>
                {i < stageFlow.length - 1 && (
                  <div style={{ flex: 1, height: 2, marginTop: 17, background: done ? "var(--background-success-main)" : "var(--border-neutral-soft)" }} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <div style={{ flex: 1, padding: "var(--spacing-16) var(--spacing-20)", display: "flex", flexDirection: "column", gap: "var(--spacing-12)" }}>

        {/* ── Offer details collapsible ── */}
        <div style={{ background: "var(--background-paper-main)", borderRadius: "var(--border-radius-8)", border: "1px solid var(--border-neutral-soft)", overflow: "hidden" }}>
          <button onClick={() => setOfferOpen(!offerOpen)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "var(--spacing-12) var(--spacing-16)", background: "transparent", border: "none", cursor: "pointer", fontFamily: "var(--font-family)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)" }}>
              <DollarSign size={15} style={{ color: "var(--icon-primary-main)" }} /> Offer Details
            </span>
            {offerOpen ? <ChevronUp size={16} style={{ color: "var(--icon-neutral-main)" }} /> : <ChevronDown size={16} style={{ color: "var(--icon-neutral-main)" }} />}
          </button>
          {offerOpen && (
            <div style={{ borderTop: "1px solid var(--border-neutral-soft)" }}>
              {/* Key fields */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
                {[
                  { label: "Job Title", value: "Customer Service Agent", icon: <Briefcase size={11} /> },
                  { label: "Work Location", value: "BGC Taguig, Philippines", icon: <MapPin size={11} /> },
                  { label: "Start Date", value: "Apr 7, 2025", icon: <Calendar size={11} /> },
                  { label: "Employment Type", value: "Regular / Full-time", icon: <Building2 size={11} /> },
                ].map((f, i) => (
                  <div key={f.label} style={{ padding: "var(--spacing-10) var(--spacing-16)", borderRight: i % 2 === 0 ? "1px solid var(--border-neutral-soft)" : "none", borderBottom: i < 2 ? "1px solid var(--border-neutral-soft)" : "none" }}>
                    <div style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)", marginBottom: 3, display: "flex", alignItems: "center", gap: 4 }}>{f.icon}{f.label}</div>
                    <div style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)" }}>{f.value}</div>
                  </div>
                ))}
              </div>
              {/* Comp table */}
              <div style={{ borderTop: "1px solid var(--border-neutral-soft)" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", padding: "var(--spacing-8) var(--spacing-16)", background: "var(--background-neutral-subtle)" }}>
                  {["Component", "Amount", "Frequency"].map(h => <span key={h} style={{ fontSize: "var(--font-size-3)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-neutral-main)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</span>)}
                </div>
                {compRows.map((row, i) => (
                  <div key={row.component} style={{ display: "grid", gridTemplateColumns: "1fr auto auto", padding: "var(--spacing-8) var(--spacing-16)", borderTop: "1px solid var(--border-neutral-soft)", background: i % 2 === 1 ? "var(--background-neutral-subtle)" : "transparent" }}>
                    <span style={{ fontSize: "var(--font-size-4)", color: "var(--text-primary-main)" }}>{row.component}</span>
                    <span style={{ fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)", textAlign: "right", paddingRight: "var(--spacing-24)" }}>{row.amount}</span>
                    <span style={{ fontSize: "var(--font-size-4)", color: "var(--text-neutral-main)" }}>{row.payout}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Approval chain ── */}
        <div style={{ background: "var(--background-paper-main)", borderRadius: "var(--border-radius-8)", border: "1px solid var(--border-neutral-soft)", overflow: "hidden" }}>
          <div style={{ padding: "var(--spacing-12) var(--spacing-16)", borderBottom: "1px solid var(--border-neutral-soft)", display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
            <User size={15} style={{ color: "var(--icon-primary-main)" }} />
            <span style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)" }}>Approval Chain</span>
            <span style={{ marginLeft: "auto", fontSize: "var(--font-size-3)", color: "var(--text-success-hard)", fontWeight: "var(--font-weight-semi-bold)", background: "var(--background-success-subtle)", padding: "2px 10px", borderRadius: "var(--border-radius-pill)" }}>All Approved</span>
          </div>
          {approvers.map((a, i) => (
            <div key={a.name} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)", padding: "var(--spacing-10) var(--spacing-16)", borderTop: i > 0 ? "1px solid var(--border-neutral-soft)" : "none" }}>
              <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--background-success-main)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CheckCircle size={16} style={{ color: "#fff" }} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-medium)", color: "var(--text-primary-main)" }}>{a.name}</div>
                <div style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)" }}>{a.title}</div>
              </div>
              <span style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)" }}>{a.date}</span>
            </div>
          ))}
        </div>

        {/* ── BGC checks ── */}
        <div style={{ background: "var(--background-paper-main)", borderRadius: "var(--border-radius-8)", border: "1px solid var(--border-neutral-soft)", overflow: "hidden" }}>
          <div style={{ padding: "var(--spacing-12) var(--spacing-16)", borderBottom: "1px solid var(--border-neutral-soft)", display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
            <Shield size={15} style={{ color: "var(--icon-primary-main)" }} />
            <span style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)" }}>Background Check</span>
            <span style={{ marginLeft: "auto", fontSize: "var(--font-size-3)", color: "var(--text-warning-main)", fontWeight: "var(--font-weight-semi-bold)", background: "var(--background-warning-subtle)", padding: "2px 10px", borderRadius: "var(--border-radius-pill)" }}>3 / 5 Clear</span>
          </div>
          {bgcChecks.map((c, i) => {
            const isClear = c.status === "Clear";
            return (
              <div key={c.label} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-12)", padding: "var(--spacing-10) var(--spacing-16)", borderTop: i > 0 ? "1px solid var(--border-neutral-soft)" : "none" }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: isClear ? "var(--background-success-subtle)" : "var(--background-warning-subtle)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {isClear ? <CheckCircle size={14} style={{ color: "var(--icon-success-main)" }} /> : <Clock size={14} style={{ color: "var(--icon-warning-main)" }} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-medium)", color: "var(--text-primary-main)" }}>{c.label}</div>
                  <div style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)" }}>{c.detail}</div>
                </div>
                <span style={{ fontSize: "var(--font-size-3)", fontWeight: "var(--font-weight-semi-bold)", color: isClear ? "var(--text-success-hard)" : "var(--text-warning-main)" }}>{c.status}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default OffersTab;
