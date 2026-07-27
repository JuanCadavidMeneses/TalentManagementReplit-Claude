import React, { useState } from "react";
import './_group.css';
import { MessageSquare, Mail, Bell, Send, Calendar, Zap, Filter, StickyNote, ChevronDown, Clock } from "lucide-react";

type Category = "All" | "Notes" | "Emails" | "System" | "AI";

const allItems = [
  { id: "n3", cat: "Notes" as Category, author: "Sarah Chen", initials: "SC", color: "var(--violet-500)", title: "Reference check initiated", body: "Reached out to both provided references. Waiting to hear back before proceeding to final offer stage.", date: "Mar 20, 2:30 PM", relDate: "2 days ago" },
  { id: "s1", cat: "System" as Category, author: "System", initials: "SY", color: "var(--grey-400)", title: "Status changed: Screening → Interviewing", body: "Notification email dispatched automatically.", date: "Mar 19, 9:15 AM", relDate: "3 days ago" },
  { id: "n2", cat: "Notes" as Category, author: "Mike Johnson", initials: "MJ", color: "var(--teal-500)", title: "Follow-up: schedule in-person interview", body: "Please coordinate with hiring manager to bring them on-site next week.", date: "Mar 18, 4:45 PM", relDate: "4 days ago" },
  { id: "e1", cat: "Emails" as Category, author: "System", initials: "SY", color: "var(--blue-500)", title: "Interview Invitation Sent", body: "Subject: iQor Interview Invitation — Customer Service Representative. Sent to candidate's primary email.", date: "Mar 16, 11:20 AM", relDate: "6 days ago" },
  { id: "n1", cat: "Notes" as Category, author: "Sarah Chen", initials: "SC", color: "var(--violet-500)", title: "Screening completed", body: "Great phone presence. Previous BPO experience is a strong plus. Highly recommend moving forward.", date: "Mar 15, 10:05 AM", relDate: "1 week ago" },
  { id: "e2", cat: "Emails" as Category, author: "Grace Lopez", initials: "GL", color: "var(--navy-500)", title: "Reply: Confirmed for screening", body: "Confirmed for Tuesday at 10 AM EST. Looking forward to it!", date: "Mar 14, 3:12 PM", relDate: "1 week ago" },
  { id: "a1", cat: "AI" as Category, author: "Ava AI", initials: "AI", color: "var(--blue-500)", title: "Profile Analysis Completed", body: "Candidate matches 92% of role requirements. Strongest: conflict resolution, CRM tooling.", date: "Jan 13, 9:02 AM", relDate: "2 months ago" },
  { id: "s2", cat: "System" as Category, author: "System", initials: "SY", color: "var(--grey-400)", title: "Application Received", body: "Applied via Careers Site. Resume parsed and profile created.", date: "Jan 13, 9:00 AM", relDate: "2 months ago" },
];

const tabs: Category[] = ["All", "Notes", "Emails", "System", "AI"];

const tabIcon: Record<Category, React.ReactNode> = {
  All: <Filter size={13} />,
  Notes: <StickyNote size={13} />,
  Emails: <Mail size={13} />,
  System: <Bell size={13} />,
  AI: <Zap size={13} />,
};

const catColor: Record<Category, string> = {
  All: "var(--text-neutral-main)",
  Notes: "var(--text-extended-violet-main)",
  Emails: "var(--text-secondary-main)",
  System: "var(--text-neutral-main)",
  AI: "var(--text-extended-blue-main)",
};

const catBg: Record<Category, string> = {
  All: "var(--background-neutral-soft)",
  Notes: "var(--background-extended-violet-subtle)",
  Emails: "var(--background-info-subtle)",
  System: "var(--background-neutral-subtle)",
  AI: "var(--background-info-subtle)",
};

export function NotesTab() {
  const [active, setActive] = useState<Category>("All");
  const [text, setText] = useState("");

  const items = active === "All" ? allItems : allItems.filter(i => i.cat === active);

  return (
    <div style={{ width: "100%", maxWidth: 680, margin: "0 auto", minHeight: "100vh", background: "var(--background-neutral-subtle)", fontFamily: "var(--font-family)", display: "flex", flexDirection: "column" }}>

      {/* ── Header ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-16) var(--spacing-20)" }}>
        <h2 style={{ fontSize: "var(--font-size-7)", fontWeight: "var(--font-weight-bold)", color: "var(--text-primary-main)", margin: 0 }}>Notes & Communications</h2>
        <p style={{ fontSize: "var(--font-size-4)", color: "var(--text-neutral-main)", marginTop: 4 }}>Grace Lopez · {allItems.length} entries</p>
      </div>

      {/* ── Filter tabs ── */}
      <div style={{ background: "var(--background-paper-main)", borderBottom: "1px solid var(--border-neutral-soft)", padding: "0 var(--spacing-20)", display: "flex", gap: 2 }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setActive(t)} style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "var(--spacing-10) var(--spacing-12)",
            borderBottom: active === t ? "2px solid var(--border-primary-main)" : "2px solid transparent",
            background: "transparent", border: "none", borderRadius: 0,
            color: active === t ? "var(--text-primary-main)" : "var(--text-neutral-main)",
            fontSize: "var(--font-size-4)", fontWeight: active === t ? "var(--font-weight-semi-bold)" : "var(--font-weight-regular)",
            cursor: "pointer", fontFamily: "var(--font-family)", whiteSpace: "nowrap",
          }}>
            {tabIcon[t]} {t}
            {t !== "All" && <span style={{ background: "var(--background-neutral-soft)", color: "var(--text-neutral-main)", borderRadius: "var(--border-radius-pill)", padding: "0 6px", fontSize: "var(--font-size-3)" }}>{allItems.filter(i => i.cat === t).length}</span>}
          </button>
        ))}
      </div>

      {/* ── Feed ── */}
      <div style={{ flex: 1, padding: "var(--spacing-16) var(--spacing-20)", display: "flex", flexDirection: "column", gap: "var(--spacing-2)" }}>
        {items.map((item, idx) => {
          const showDate = idx === 0 || items[idx - 1].relDate !== item.relDate;
          return (
            <React.Fragment key={item.id}>
              {showDate && (
                <div style={{ display: "flex", alignItems: "center", gap: "var(--spacing-8)", margin: "var(--spacing-8) 0 var(--spacing-4)" }}>
                  <div style={{ flex: 1, height: 1, background: "var(--border-neutral-soft)" }} />
                  <span style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 4 }}>
                    <Clock size={11} />{item.relDate}
                  </span>
                  <div style={{ flex: 1, height: 1, background: "var(--border-neutral-soft)" }} />
                </div>
              )}
              <div style={{ display: "flex", gap: "var(--spacing-12)", background: "var(--background-paper-main)", borderRadius: "var(--border-radius-8)", padding: "var(--spacing-12) var(--spacing-14)", border: "1px solid var(--border-neutral-soft)" }}>
                <div style={{ width: 34, height: 34, borderRadius: "50%", background: item.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-bold)", flexShrink: 0 }}>
                  {item.initials}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: "var(--font-size-5)", fontWeight: "var(--font-weight-semi-bold)", color: "var(--text-primary-main)" }}>{item.title}</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, padding: "2px 8px", borderRadius: "var(--border-radius-pill)", background: catBg[item.cat], color: catColor[item.cat], fontSize: "var(--font-size-3)", fontWeight: "var(--font-weight-medium)", flexShrink: 0 }}>
                      {tabIcon[item.cat]}{item.cat}
                    </span>
                  </div>
                  {item.body && <p style={{ fontSize: "var(--font-size-4)", color: "var(--text-neutral-main)", margin: "4px 0", lineHeight: 1.5 }}>{item.body}</p>}
                  <span style={{ fontSize: "var(--font-size-3)", color: "var(--text-neutral-main)", opacity: 0.7 }}>{item.author} · {item.date}</span>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* ── Compose ── */}
      <div style={{ background: "var(--background-paper-main)", borderTop: "1px solid var(--border-neutral-soft)", padding: "var(--spacing-12) var(--spacing-20)", display: "flex", gap: "var(--spacing-10)", alignItems: "flex-end" }}>
        <textarea
          value={text} onChange={e => setText(e.target.value)}
          placeholder="Add a note…"
          rows={2}
          style={{ flex: 1, resize: "none", border: "1px solid var(--border-neutral-soft)", borderRadius: "var(--border-radius-8)", padding: "var(--spacing-8) var(--spacing-12)", fontFamily: "var(--font-family)", fontSize: "var(--font-size-4)", color: "var(--text-primary-main)", outline: "none" }}
        />
        <button disabled={!text.trim()} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "var(--spacing-8) var(--spacing-16)", background: text.trim() ? "var(--background-primary-main)" : "var(--background-neutral-soft)", color: text.trim() ? "#fff" : "var(--text-neutral-main)", border: "none", borderRadius: "var(--border-radius-8)", fontSize: "var(--font-size-4)", fontWeight: "var(--font-weight-semi-bold)", cursor: text.trim() ? "pointer" : "default", fontFamily: "var(--font-family)" }}>
          <Send size={14} /> Save
        </button>
      </div>
    </div>
  );
}

export default NotesTab;
