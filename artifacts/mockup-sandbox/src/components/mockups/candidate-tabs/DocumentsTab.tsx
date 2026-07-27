import React, { useState } from "react";
import './_group.css';
import { CheckCircle2, XCircle, Clock, Upload, Download, Trash2, Eye, UploadCloud, FileCheck, AlertTriangle, FileText } from "lucide-react";

type Status = "Verified" | "Validated" | "Uploaded" | "Rejected" | "Pending";

interface Doc {
  id: number; name: string; mandatory: boolean; status: Status; filename?: string | null; date?: string | null; note?: string;
}

const docs: Doc[] = [
  { id: 1, name: "Government Valid ID",    mandatory: true,  status: "Verified",  filename: "valid_id.pdf",     date: "Mar 10" },
  { id: 2, name: "Previous Payslip / COE", mandatory: true,  status: "Validated", filename: "payslip_2024.pdf", date: "Mar 11" },
  { id: 3, name: "SSS Number Document",    mandatory: true,  status: "Uploaded",  filename: "sss_doc.pdf",      date: "Mar 12" },
  { id: 4, name: "TIN Document",           mandatory: true,  status: "Rejected",  filename: "tin_blurry.jpg",   date: "Mar 12", note: "Image is blurry and illegible. Please re-upload a clear copy." },
  { id: 5, name: "NBI Clearance",          mandatory: true,  status: "Pending" },
  { id: 6, name: "Birth Certificate",      mandatory: true,  status: "Uploaded",  filename: "birth_cert.pdf",   date: "Mar 14" },
  { id: 7, name: "Marriage Contract",      mandatory: false, status: "Pending" },
  { id: 8, name: "School Record",          mandatory: true,  status: "Verified",  filename: "diploma.pdf",      date: "Mar 10" },
];

const cfg: Record<Status, { bg: string; border: string; color: string; label: string; icon: React.ReactNode }> = {
  Verified:  { bg: "var(--background-extended-violet-subtle)", border: "var(--border-extended-violet-soft)", color: "var(--text-extended-violet-main)", label: "Verified",  icon: <CheckCircle2 size={13} /> },
  Validated: { bg: "var(--background-extended-teal-subtle)",   border: "var(--border-extended-teal-soft)",   color: "var(--text-extended-teal-main)",   label: "Validated", icon: <FileCheck    size={13} /> },
  Uploaded:  { bg: "var(--background-info-subtle)",            border: "var(--border-extended-blue-soft)",   color: "var(--text-secondary-main)",       label: "Uploaded",  icon: <Clock        size={13} /> },
  Rejected:  { bg: "var(--background-error-subtle)",           border: "var(--border-error-soft)",           color: "var(--text-error-main)",           label: "Rejected",  icon: <XCircle      size={13} /> },
  Pending:   { bg: "var(--background-warning-subtle)",         border: "var(--border-warning-soft)",         color: "var(--text-warning-main)",         label: "Pending",   icon: <UploadCloud  size={13} /> },
};

const summaryBuckets = [
  { label: "Verified", count: docs.filter(d => d.status === "Verified" || d.status === "Validated").length, bg: "var(--background-extended-violet-subtle)", color: "var(--text-extended-violet-main)", icon: <CheckCircle2 size={16} /> },
  { label: "Uploaded", count: docs.filter(d => d.status === "Uploaded").length, bg: "var(--background-info-subtle)", color: "var(--text-secondary-main)", icon: <UploadCloud size={16} /> },
  { label: "Rejected", count: docs.filter(d => d.status === "Rejected").length, bg: "var(--background-error-subtle)", color: "var(--text-error-main)", icon: <XCircle size={16} /> },
  { label: "Pending",  count: docs.filter(d => d.status === "Pending").length,  bg: "var(--background-warning-subtle)", color: "var(--text-warning-main)", icon: <Clock size={16} /> },
];

const total = docs.filter(d => d.mandatory).length;
const done = docs.filter(d => d.mandatory && (d.status === "Verified" || d.status === "Validated")).length;
const pct = Math.round((done / total) * 100);
const r = 30, circ = 2 * Math.PI * r;

type FilterKey = "All" | Status;
const filters: FilterKey[] = ["All", "Verified", "Validated", "Uploaded", "Rejected", "Pending"];

export function DocumentsTab() {
  const [filter, setFilter] = useState<FilterKey>("All");
  const visible = filter === "All" ? docs : docs.filter(d => d.status === filter);

  return (
    <div style={{ width: "100%", maxWidth: 680, margin: "0 auto", minHeight: "100vh", background: "var(--background-neutral-subtle)", fontFamily: "var(--font-family)", display: "flex", flexDirection: "column" }}>

      {/* ── Header ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-16) var(--spacing-20)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ fontSize: "var(--font-size-7)", fontWeight: "var(--font-weight-bold)", color: "var(--text-primary-main)", margin: 0 }}>Documents</h2>
          <p style={{ fontSize: "var(--font-size-4)", color: "var(--text-neutral-main)", marginTop: 4 }}>{done} of {total} mandatory documents verified</p>
        </div>
        <button style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "var(--spacing-8) var(--spacing-16)", background: "var(--background-primary-main)", color: "#fff", border: "none", borderRadius: "var(--border-radius-8)", fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-semi-bold)", cursor: "pointer", fontFamily: "var(--font-family)" }}>
          <Upload size={14} /> Upload
        </button>
      </div>

      {/* ── Progress + summary row ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-16) var(--spacing-20)", display: "flex", alignItems: "center", gap: "var(--spacing-24)" }}>
        <div style={{ position: "relative", width: 76, height: 76, flexShrink: 0 }}>
          <svg width={76} height={76} style={{ transform: "rotate(-90deg)" }}>
            <circle cx={38} cy={38} r={r} fill="none" stroke="var(--border-neutral-soft)" strokeWidth={7} />
            <circle cx={38} cy={38} r={r} fill="none" stroke="var(--violet-500)" strokeWidth={7} strokeDasharray={`${(pct / 100) * circ} ${circ}`} strokeLinecap="round" />
          </svg>
          <span style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: "var(--font-size-6)", fontWeight: "var(--font-weight-bold)", color: "var(--text-primary-main)", lineHeight: 1 }}>{pct}%</span>
            <span style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)" }}>done</span>
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-8)", flex: 1 }}>
          {summaryBuckets.map(b => (
            <div key={b.label} onClick={() => setFilter(b.label as FilterKey)} style={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", background: b.bg, borderRadius: "var(--border-radius-8)", padding: "var(--spacing-8) var(--spacing-12)", cursor: "pointer" }}>
              <span style={{ color: b.color, display: "flex" }}>{b.icon}</span>
              <span style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-bold)", color: b.color }}>{b.count}</span>
              <span style={{ fontSize: "var(--font-size-4)", color: "var(--text-neutral-main)" }}>{b.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Filter pills ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-10) var(--spacing-20)", display: "flex", gap: "var(--spacing-8)", flexWrap: "wrap" }}>
        {filters.map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{ padding: "3px 12px", borderRadius: "var(--border-radius-pill)", border: `1px solid ${filter === f ? "var(--border-primary-main)" : "var(--border-neutral-soft)"}`, background: filter === f ? "var(--background-primary-main)" : "transparent", color: filter === f ? "#fff" : "var(--text-neutral-main)", fontSize: "var(--font-size-4)", cursor: "pointer", fontFamily: "var(--font-family)" }}>
            {f}
          </button>
        ))}
      </div>

      {/* ── Doc list ── */}
      <div style={{ flex: 1, padding: "var(--spacing-16) var(--spacing-20)", display: "flex", flexDirection: "column", gap: "var(--spacing-8)" }}>
        {visible.map(doc => {
          const s = cfg[doc.status];
          return (
            <div key={doc.id} style={{ background: "var(--background-paper-main)", borderRadius: "var(--border-radius-8)", border: `1px solid ${doc.status === "Rejected" ? "var(--border-error-soft)" : "var(--border-neutral-soft)"}`, padding: "var(--spacing-12) var(--spacing-16)", display: "flex", flexDirection: "column", gap: "var(--spacing-8)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-10)" }}>
                <div style={{ width: 36, height: 36, borderRadius: "var(--border-radius-8)", background: s.bg, display: "flex", alignItems: "center", justifyContent: "center", color: s.color, flexShrink: 0 }}>
                  <FileText size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)" }}>
                    <span style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)" }}>{doc.name}</span>
                    {doc.mandatory && <span style={{ fontSize: "var(--font-size-3)", color: "var(--text-error-main)", fontWeight: "var(--font-weight-medium)" }}>Required</span>}
                  </div>
                  {doc.filename && <span style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)" }}>{doc.filename} · {doc.date}</span>}
                </div>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 10px", borderRadius: "var(--border-radius-pill)", background: s.bg, border: `1px solid ${s.border}`, color: s.color, fontSize: "var(--font-size-3)", fontWeight: "var(--font-weight-medium)", flexShrink: 0 }}>
                  {s.icon}{s.label}
                </span>
              </div>
              {doc.note && (
                <div style={{ display: "flex", gap: "var(--spacing-8)", alignItems: "flex-start", background: "var(--background-error-subtle)", borderRadius: "var(--border-radius-4)", padding: "var(--spacing-8) var(--spacing-10)" }}>
                  <AlertTriangle size={13} style={{ color: "var(--text-error-main)", flexShrink: 0, marginTop: 2 }} />
                  <span style={{ fontSize: "var(--font-size-4)", color: "var(--text-error-main)" }}>{doc.note}</span>
                </div>
              )}
              <div style={{ display: "flex", gap: "var(--spacing-8)" }}>
                {doc.filename && (
                  <>
                    <button style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 10px", background: "transparent", border: "1px solid var(--border-neutral-soft)", borderRadius: "var(--border-radius-8)", color: "var(--text-neutral-main)", fontSize: "var(--font-size-4)", cursor: "pointer", fontFamily: "var(--font-family)" }}><Eye size={12} /> View</button>
                    <button style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 10px", background: "transparent", border: "1px solid var(--border-neutral-soft)", borderRadius: "var(--border-radius-8)", color: "var(--text-neutral-main)", fontSize: "var(--font-size-4)", cursor: "pointer", fontFamily: "var(--font-family)" }}><Download size={12} /> Download</button>
                  </>
                )}
                {!doc.filename && (
                  <button style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 10px", background: "var(--background-primary-main)", border: "none", borderRadius: "var(--border-radius-8)", color: "#fff", fontSize: "var(--font-size-4)", cursor: "pointer", fontFamily: "var(--font-family)" }}><UploadCloud size={12} /> Upload</button>
                )}
                {doc.status === "Rejected" && (
                  <button style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 10px", background: "var(--background-error-subtle)", border: "1px solid var(--border-error-soft)", borderRadius: "var(--border-radius-8)", color: "var(--text-error-main)", fontSize: "var(--font-size-4)", cursor: "pointer", fontFamily: "var(--font-family)" }}><UploadCloud size={12} /> Re-upload</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default DocumentsTab;
