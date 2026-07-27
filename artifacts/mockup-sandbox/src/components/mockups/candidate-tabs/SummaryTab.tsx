import React from "react";
import './_group.css';
import { User, Briefcase, MapPin, Calendar, Globe, Hash, Building2, Phone, Mail, Clock, TrendingUp, Star, Award } from "lucide-react";

const stages = [
  { key: "applied", label: "Applied", done: true },
  { key: "screen", label: "Screening", done: true },
  { key: "interview", label: "Interview", done: true },
  { key: "offer", label: "Offer", done: true },
  { key: "prehire", label: "PreHire", done: false, current: true },
  { key: "hired", label: "Hired", done: false },
];

function Tag({ label, bg, color }: { label: string; bg: string; color: string }) {
  return (
    <span style={{ padding: "3px 10px", borderRadius: "var(--border-radius-pill)", background: bg, color, fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-medium)", whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

function KV({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)", fontWeight: "var(--font-weight-medium)", display: "flex", alignItems: "center", gap: 4 }}>
        {icon && <span style={{ display: "flex", color: "var(--icon-neutral-main)" }}>{icon}</span>}
        {label}
      </span>
      <span style={{ fontSize: "var(--font-size-5)", color: "var(--text-primary-main)", fontWeight: "var(--font-weight-semi-bold)" }}>{value}</span>
    </div>
  );
}

function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "var(--spacing-16)" }}>
      <div style={{ fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-neutral-main)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "var(--spacing-10)", paddingBottom: "var(--spacing-8)", borderBottom: "1px solid var(--border-neutral-soft)" }}>
        {title}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--spacing-12) var(--spacing-16)" }}>
        {children}
      </div>
    </div>
  );
}

function ScoreRing({ score, label, color }: { score: number; label: string; color: string }) {
  const r = 22, circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <div style={{ position: "relative", width: 56, height: 56 }}>
        <svg width={56} height={56} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={28} cy={28} r={r} fill="none" stroke="var(--border-neutral-soft)" strokeWidth={5} />
          <circle cx={28} cy={28} r={r} fill="none" stroke={color} strokeWidth={5} strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
        </svg>
        <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-bold)", color: "var(--text-primary-main)" }}>
          {score}
        </span>
      </div>
      <span style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)", fontWeight: "var(--font-weight-medium)" }}>{label}</span>
    </div>
  );
}

export function SummaryTab() {
  return (
    <div style={{ width: "100%", maxWidth: 680, margin: "0 auto", minHeight: "100vh", background: "var(--background-neutral-subtle)", fontFamily: "var(--font-family)", display: "flex", flexDirection: "column" }}>

      {/* ── Hero Banner ── */}
      <div style={{ background: "var(--background-primary-main)", padding: "var(--spacing-20) var(--spacing-24)", color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-16)", marginBottom: "var(--spacing-12)" }}>
          <div style={{ width: 60, height: 60, borderRadius: "50%", background: "rgba(255,255,255,0.15)", border: "2px solid rgba(255,255,255,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "var(--font-size-7)", fontWeight: "var(--font-weight-bold)", flexShrink: 0, letterSpacing: 1 }}>
            GL
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: "var(--font-size-8)", fontWeight: "var(--font-weight-bold)", margin: 0, lineHeight: 1.2 }}>Grace Lopez</h1>
            <p style={{ fontSize: "var(--font-size-4)", opacity: 0.75, marginTop: 4, fontWeight: "var(--font-weight-medium)" }}>Customer Service Agent</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            <span style={{ background: "rgba(255,255,255,0.18)", borderRadius: "var(--border-radius-pill)", padding: "3px 12px", fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-medium)" }}>App #1024789</span>
            <span style={{ fontSize: "var(--font-size-3)", opacity: 0.65 }}>Applied Mar 10, 2025</span>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--spacing-8)" }}>
          {[
            { label: "Active", bg: "var(--background-success-soft)", color: "var(--text-success-hard)" },
            { label: "Intermediate English", bg: "var(--background-info-soft)", color: "var(--text-secondary-main)" },
            { label: "Pre-Emp Verified", bg: "var(--background-extended-violet-soft)", color: "var(--text-extended-violet-main)" },
          ].map(t => <Tag key={t.label} {...t} />)}
        </div>
      </div>

      {/* ── Pipeline stepper ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-12) var(--spacing-24)" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {stages.map((s, i) => (
            <React.Fragment key={s.key}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ width: 24, height: 24, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "var(--font-size-3)", fontWeight: "var(--font-weight-bold)", background: s.done ? "var(--background-success-main)" : s.current ? "var(--background-primary-main)" : "var(--background-neutral-soft)", color: s.done || s.current ? "#fff" : "var(--text-neutral-main)", boxShadow: s.current ? "0 0 0 3px var(--background-primary-soft)" : "none" }}>
                  {s.done ? "✓" : i + 1}
                </div>
                <span style={{ fontSize: "var(--font-size-3)", color: s.current ? "var(--text-primary-main)" : s.done ? "var(--text-success-main)" : "var(--text-neutral-main)", fontWeight: s.current ? "var(--font-weight-semi-bold)" : "var(--font-weight-regular)", whiteSpace: "nowrap" }}>{s.label}</span>
              </div>
              {i < stages.length - 1 && <div style={{ flex: 1, height: 2, marginBottom: 16, background: s.done ? "var(--background-success-main)" : "var(--border-neutral-soft)" }} />}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* ── Score rings ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-16) var(--spacing-24)", display: "flex", justifyContent: "space-around" }}>
        <ScoreRing score={92} label="AVA Match" color="var(--teal-500)" />
        <ScoreRing score={88} label="English" color="var(--navy-light-600)" />
        <ScoreRing score={78} label="Typing WPM" color="var(--violet-500)" />
        <ScoreRing score={95} label="Overall" color="var(--green-500)" />
      </div>

      {/* ── Info sections ── */}
      <div style={{ flex: 1, padding: "var(--spacing-20) var(--spacing-24)", background: "var(--background-paper-main)" }}>
        <InfoSection title="Personal">
          <KV label="Date of Birth" value="Jun 15, 1998" icon={<Calendar size={11} />} />
          <KV label="Gender" value="Female" icon={<User size={11} />} />
          <KV label="Civil Status" value="Single" />
          <KV label="Nationality" value="Filipino" icon={<Globe size={11} />} />
        </InfoSection>
        <InfoSection title="Contact">
          <KV label="Mobile" value="+63 917 555 0123" icon={<Phone size={11} />} />
          <KV label="Email" value="grace.lopez@email.com" icon={<Mail size={11} />} />
          <KV label="Address" value="Makati City, Philippines" icon={<MapPin size={11} />} />
          <KV label="Province" value="Metro Manila" />
        </InfoSection>
        <InfoSection title="Application">
          <KV label="Application ID" value="1024789" icon={<Hash size={11} />} />
          <KV label="Work Location" value="BGC Taguig" icon={<MapPin size={11} />} />
          <KV label="Cost Center" value="1001-PHL-BGC" icon={<Building2 size={11} />} />
          <KV label="Profit Center" value="PC-1200" icon={<TrendingUp size={11} />} />
        </InfoSection>
      </div>
    </div>
  );
}

export default SummaryTab;
