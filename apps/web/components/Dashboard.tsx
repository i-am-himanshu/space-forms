"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

// ─── Types ───────────────────────────────────────────────────────────────────

type FormStatus = "live" | "paused" | "draft";
type RecruitStatus = "active" | "review" | "pending";

interface MissionForm {
  id: number;
  title: string;
  sector: string;
  status: FormStatus;
  responses: number;
  completion: number;
  questions: number;
  created: string;
}

interface Recruit {
  initials: string;
  name: string;
  sector: string;
  clearance: string;
  status: RecruitStatus;
  color: string;
}

// ─── Data ────────────────────────────────────────────────────────────────────

const FORMS: MissionForm[] = [
  { id: 1, title: "Recruit Registration",     sector: "SECTOR-ALL",  status: "live",   responses: 1284, completion: 84, questions: 7,  created: "12 DEC" },
  { id: 2, title: "Mission Debrief Survey",   sector: "DEEP-SPACE",  status: "live",   responses: 876,  completion: 67, questions: 11, created: "08 DEC" },
  { id: 3, title: "Equipment Requisition",    sector: "MOON-BASE",   status: "live",   responses: 432,  completion: 52, questions: 9,  created: "04 DEC" },
  { id: 4, title: "Sector Feedback",          sector: "LOW-ORBIT",   status: "live",   responses: 319,  completion: 78, questions: 6,  created: "01 DEC" },
  { id: 5, title: "Clearance Upgrade",        sector: "CLASSIFIED",  status: "paused", responses: 87,   completion: 61, questions: 14, created: "28 NOV" },
  { id: 6, title: "Health & Vitals Check",    sector: "MARS-COLONY", status: "paused", responses: 203,  completion: 45, questions: 8,  created: "24 NOV" },
  { id: 7, title: "Commander Evaluation",     sector: "CLASSIFIED",  status: "draft",  responses: 0,    completion: 0,  questions: 16, created: "TODAY"  },
  { id: 8, title: "New Sector Onboarding",    sector: "ALL-SECTORS", status: "draft",  responses: 0,    completion: 0,  questions: 10, created: "TODAY"  },
];

const RECRUITS: Recruit[] = [
  { initials: "AX", name: "Astra X-7",    sector: "DEEP SPACE",  clearance: "ALPHA", status: "active",  color: "#38bdf8" },
  { initials: "ZN", name: "Zephyr Nova",  sector: "LOW ORBIT",   clearance: "BETA",  status: "review",  color: "#22c55e" },
  { initials: "OR", name: "Orion Ray",    sector: "MARS COLONY", clearance: "GAMMA", status: "pending", color: "#f59e0b" },
  { initials: "LV", name: "Luna Vex",     sector: "MOON BASE",   clearance: "DELTA", status: "active",  color: "#38bdf8" },
];

const ACTIVITY = [
  { color: "#22c55e", text: "New recruit registered — callsign ASTRA-X7",                  time: "2 MIN AGO // SECTOR-3"   },
  { color: "#38bdf8", text: "Form MISSION-DEBRIEF response threshold reached",              time: "17 MIN AGO // AUTO-ALERT" },
  { color: "#f59e0b", text: "Clearance upgrade request flagged for review",                 time: "1H 4M AGO // SECTOR-1"   },
  { color: "#22c55e", text: "Equipment form deployed to Moon Base sector",                  time: "3H 22M AGO // SECTOR-2"  },
  { color: "#ef4444", text: "Uplink error on form SURVEY-09 — retry succeeded",             time: "6H 41M AGO // SYS"       },
];

const ALERTS = [
  { color: "#f59e0b", text: "Survey-09 completion rate dropped below 60% threshold", severity: "WARNING", time: "14 MIN AGO"  },
  { color: "#f59e0b", text: "3 recruits pending clearance review for over 48 hours", severity: "WARNING", time: "2H AGO"      },
  { color: "#22c55e", text: "All uplink channels nominal — no packet loss detected",  severity: "NOMINAL", time: "CONTINUOUS"  },
  { color: "#22c55e", text: "Database sync complete — 1,284 records verified",        severity: "NOMINAL", time: "1H AGO"      },
];

const SECTORS = [
  { label: "DEEP SPACE",  pct: 72, color: "#38bdf8" },
  { label: "LOW ORBIT",   pct: 54, color: "#22c55e" },
  { label: "MOON BASE",   pct: 38, color: "#f59e0b" },
  { label: "MARS COLONY", pct: 21, color: "#ef4444" },
];

const WEEK_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const WEEK_DATA = [34, 51, 42, 67, 89, 74, 58];

const NAV = [
  { label: "OVERVIEW",  href: "/dashboard"          },
  { label: "FORMS",     href: "/dashboard/forms"    },
  { label: "RECRUITS",  href: "/dashboard/recruits" },
  { label: "ANALYTICS", href: "/dashboard/analytics"},
  { label: "SETTINGS",  href: "/dashboard/settings" },
];

// ─── Shared style helpers ─────────────────────────────────────────────────────

const mono: React.CSSProperties = { fontFamily: "'Share Tech Mono', monospace" };

const BADGE_STYLES: Record<string, { color: string; bg: string; border: string }> = {
  live:    { color: "#22c55e", bg: "rgba(34,197,94,0.1)",  border: "rgba(34,197,94,0.3)"  },
  active:  { color: "#22c55e", bg: "rgba(34,197,94,0.1)",  border: "rgba(34,197,94,0.3)"  },
  paused:  { color: "#f59e0b", bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.3)" },
  pending: { color: "#f59e0b", bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.3)" },
  draft:   { color: "#4a7fa5", bg: "rgba(74,127,165,0.1)", border: "#1a3050"               },
  review:  { color: "#38bdf8", bg: "rgba(56,189,248,0.1)", border: "rgba(56,189,248,0.3)" },
};

// ─── Small reusable pieces ────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const s = BADGE_STYLES[status] ?? BADGE_STYLES.draft;
  return (
    <span style={{ ...mono, fontSize: 9, letterSpacing: "2px", padding: "3px 8px", borderRadius: 20, color: s.color, background: s.bg, border: `1px solid ${s.border}`, whiteSpace: "nowrap" }}>
      {status.toUpperCase()}
    </span>
  );
}

function LiveClock() {
  const [time, setTime] = useState("--:--:-- UTC");
  useEffect(() => {
    const tick = () => {
      const n = new Date();
      const p = (v: number) => String(v).padStart(2, "0");
      setTime(`${p(n.getUTCHours())}:${p(n.getUTCMinutes())}:${p(n.getUTCSeconds())} UTC`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span>{time}</span>;
}

function Panel({ label, badge, badgeColor = "#4a7fa5", badgeBorder = "#1a3050", children, style }: {
  label: string; badge?: string; badgeColor?: string; badgeBorder?: string;
  children: React.ReactNode; style?: React.CSSProperties;
}) {
  return (
    <div style={{ background: "#080f20", border: "1px solid #1a3050", borderRadius: 8, overflow: "hidden", ...style }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #1a3050", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ ...mono, fontSize: 9, letterSpacing: "3px", color: "#4a7fa5" }}>{label}</span>
        {badge && (
          <span style={{ ...mono, fontSize: 9, letterSpacing: "1px", padding: "2px 8px", borderRadius: 20, background: "#050b18", border: `1px solid ${badgeBorder}`, color: badgeColor }}>
            {badge}
          </span>
        )}
      </div>
      <div style={{ padding: 16 }}>{children}</div>
    </div>
  );
}

function KpiCard({ label, target, suffix = "", delta, deltaUp, accentColor }: {
  label: string; target: number; suffix?: string; delta: string; deltaUp: boolean; accentColor: string;
}) {
  const [val, setVal] = useState(0);
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const dur = 900;
    let start: number | null = null;
    const step = (ts: number) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / dur, 1);
      setVal(Math.round(p * target));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target]);

  return (
    <div style={{ background: "#080f20", border: "1px solid #1a3050", borderRadius: 8, padding: 16, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: accentColor }} />
      <div style={{ ...mono, fontSize: 9, letterSpacing: "3px", color: "#4a7fa5", marginBottom: 8 }}>{label}</div>
      <div style={{ fontFamily: "'Orbitron', sans-serif", fontSize: 22, fontWeight: 700, color: "#e2f0fb", lineHeight: 1, marginBottom: 4 }}>
        {val.toLocaleString()}{suffix}
      </div>
      <div style={{ ...mono, fontSize: 10, letterSpacing: "1px", color: deltaUp ? "#22c55e" : "#ef4444" }}>
        {deltaUp ? "↑" : "↓"} {delta}
      </div>
    </div>
  );
}

function ResponseChart() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let chart: { destroy: () => void } | null = null;
    import("chart.js").then(({ Chart, registerables }) => {
      Chart.register(...registerables);
      if (!canvasRef.current) return;
      chart = new Chart(canvasRef.current, {
        type: "bar",
        data: {
          labels: WEEK_DAYS,
          datasets: [{ label: "Responses", data: WEEK_DATA, backgroundColor: "rgba(56,189,248,0.2)", borderColor: "#38bdf8", borderWidth: 1.5, borderRadius: 3 }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: "#4a7fa5", font: { family: "'Share Tech Mono', monospace", size: 10 }, maxRotation: 0 }, grid: { color: "rgba(26,48,80,0.5)" }, border: { color: "#1a3050" } },
            y: { ticks: { color: "#4a7fa5", font: { family: "'Share Tech Mono', monospace", size: 10 } }, grid: { color: "rgba(26,48,80,0.5)" }, border: { color: "#1a3050" } },
          },
        },
      });
    });
    return () => { chart?.destroy(); };
  }, []);
  return (
    <div style={{ position: "relative", width: "100%", height: 160 }}>
      <canvas ref={canvasRef} role="img" aria-label="7-day response bar chart">
        {WEEK_DAYS.map((d, i) => `${d}: ${WEEK_DATA[i]}`).join(", ")}
      </canvas>
    </div>
  );
}

// ─── Section components ───────────────────────────────────────────────────────

function HudBar() {
  return (
    <div style={{ background: "#080f20", borderBottom: "1px solid #1a3050", padding: "10px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, zIndex: 50 }}>
      <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
        {["#22c55e", "#f59e0b", "#ef4444"].map((c, i) => (
          <span key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: c, display: "inline-block", ...(i === 0 ? { animation: "mcPulse 2s ease-in-out infinite" } : {}) }} />
        ))}
      </div>
      <span style={{ ...mono, fontSize: 10, letterSpacing: "3px", color: "#4a7fa5" }}>MISSION CONTROL // COMMAND DASHBOARD</span>
      <span style={{ ...mono, fontSize: 10, letterSpacing: "2px", color: "#4a7fa5" }}><LiveClock /></span>
    </div>
  );
}

function DashNav({ active }: { active: string }) {
  return (
    <div style={{ display: "flex", borderBottom: "1px solid #1a3050", marginBottom: 20, overflowX: "auto" }}>
      {NAV.map((item) => {
        const isActive = item.label === active;
        return (
          <Link key={item.href} href={item.href} style={{ ...mono, fontSize: 11, letterSpacing: "2px", color: isActive ? "#38bdf8" : "#4a7fa5", padding: "10px 16px", borderBottom: isActive ? "2px solid #38bdf8" : "2px solid transparent", marginBottom: -1, textDecoration: "none", whiteSpace: "nowrap" }}>
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}

function TelemetryStrip() {
  const items = [
    { k: "STATUS",    v: "NOMINAL",    c: "#22c55e" },
    { k: "FORMS",     v: "8 ACTIVE",   c: "#38bdf8" },
    { k: "UPLINK",    v: "LINKED",     c: "#22c55e" },
    { k: "ALERTS",    v: "2 WARNINGS", c: "#f59e0b" },
    { k: "BUILD",     v: "V1.0.0",     c: "#38bdf8" },
  ];
  return (
    <div style={{ background: "#080f20", borderTop: "1px solid #1a3050", padding: "8px 24px", display: "flex", gap: 32, flexWrap: "wrap" }}>
      {items.map((t) => (
        <span key={t.k} style={{ ...mono, fontSize: 10, letterSpacing: "1px" }}>
          <span style={{ color: "#4a7fa5", marginRight: 6 }}>{t.k}</span>
          <span style={{ color: t.c }}>{t.v}</span>
        </span>
      ))}
    </div>
  );
}

function KpiGrid() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 18 }}>
      <KpiCard label="TOTAL FORMS"      target={24}   suffix=""  delta="3 THIS WEEK"       deltaUp={true}  accentColor="#38bdf8" />
      <KpiCard label="TOTAL RESPONSES"  target={4821} suffix=""  delta="12% VS LAST CYCLE" deltaUp={true}  accentColor="#22c55e" />
      <KpiCard label="COMPLETION RATE"  target={73}   suffix="%" delta="4.2% DELTA"        deltaUp={true}  accentColor="#f59e0b" />
      <KpiCard label="AVG RESPONSE TIME" target={47}  suffix="s" delta="8s FROM TARGET"    deltaUp={false} accentColor="#ef4444" />
    </div>
  );
}

function ChartsRow() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14, marginBottom: 16 }}>
      <Panel label="RESPONSE TELEMETRY // 7-DAY FEED" badge="● LIVE" badgeColor="#22c55e" badgeBorder="rgba(34,197,94,0.4)">
        <ResponseChart />
      </Panel>
      <Panel label="SECTOR DISTRIBUTION" badge="4 SECTORS">
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {SECTORS.map((s) => (
            <div key={s.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ ...mono, fontSize: 10, color: "#4a7fa5", letterSpacing: "1px", width: 90, flexShrink: 0 }}>{s.label}</span>
              <div style={{ flex: 1, background: "#0d1a2a", borderRadius: 2, height: 4 }}>
                <div style={{ width: `${s.pct}%`, height: 4, borderRadius: 2, background: s.color }} />
              </div>
              <span style={{ ...mono, fontSize: 10, color: "#38bdf8", width: 32, textAlign: "right" }}>{s.pct}%</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function barColor(status: FormStatus, completion: number) {
  if (status === "draft") return "#1a3050";
  if (completion >= 70) return "#22c55e";
  if (completion >= 50) return "#38bdf8";
  return "#f59e0b";
}

function FormsPanel() {
  const shown = FORMS.filter((f) => f.status !== "draft").slice(0, 4);
  return (
    <Panel label="ACTIVE MISSION FORMS" badge={`${FORMS.length} FORMS`}>
      {shown.map((f, i) => (
        <div key={f.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: i < shown.length - 1 ? "1px solid #0d1a2a" : "none" }}>
          <div>
            <div style={{ ...mono, fontSize: 12, color: "#e2f0fb", letterSpacing: ".5px" }}>{f.title}</div>
            <div style={{ ...mono, fontSize: 10, color: "#4a7fa5", letterSpacing: "1px", marginTop: 2 }}>{f.status.toUpperCase()} // {f.sector}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: "'Orbitron', sans-serif", fontSize: 13, fontWeight: 700, color: "#38bdf8" }}>{f.responses.toLocaleString()}</div>
            <div style={{ width: 80, height: 4, background: "#0d1a2a", borderRadius: 2, marginTop: 4 }}>
              <div style={{ width: `${f.completion}%`, height: 4, borderRadius: 2, background: barColor(f.status, f.completion) }} />
            </div>
          </div>
        </div>
      ))}
      <Link href="/dashboard/forms" style={{ ...mono, fontSize: 10, color: "#38bdf8", letterSpacing: "2px", marginTop: 12, display: "block" }}>
        VIEW ALL FORMS →
      </Link>
    </Panel>
  );
}

function RecruitsPanel() {
  return (
    <Panel label="RECENT RECRUITS" badge="● LIVE" badgeColor="#22c55e" badgeBorder="rgba(34,197,94,0.4)">
      {RECRUITS.map((r, i) => (
        <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 12, padding: "9px 0", borderBottom: i < RECRUITS.length - 1 ? "1px solid #0d1a2a" : "none" }}>
          <div style={{ width: 30, height: 30, borderRadius: "50%", border: `1px solid ${r.color}55`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, letterSpacing: 1, color: r.color, flexShrink: 0, fontFamily: "'Share Tech Mono', monospace" }}>
            {r.initials}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ ...mono, fontSize: 12, color: "#e2f0fb", letterSpacing: ".5px" }}>{r.name}</div>
            <div style={{ ...mono, fontSize: 10, color: "#4a7fa5", letterSpacing: "1px", marginTop: 1 }}>{r.sector} // {r.clearance}</div>
          </div>
          <StatusBadge status={r.status} />
        </div>
      ))}
    </Panel>
  );
}

function ActivityPanel() {
  return (
    <Panel label="MISSION ACTIVITY LOG" badge="LAST 24H">
      {ACTIVITY.map((item, i) => (
        <div key={i} style={{ display: "flex", gap: 12, padding: "8px 0", borderBottom: i < ACTIVITY.length - 1 ? "1px solid #0d1a2a" : "none" }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: item.color, marginTop: 4, flexShrink: 0 }} />
          <div>
            <div style={{ ...mono, fontSize: 12, color: "#e2f0fb", letterSpacing: ".5px", lineHeight: 1.5 }}>{item.text}</div>
            <div style={{ ...mono, fontSize: 10, color: "#4a7fa5", letterSpacing: "1px", marginTop: 2 }}>{item.time}</div>
          </div>
        </div>
      ))}
    </Panel>
  );
}

function AlertsPanel() {
  return (
    <Panel label="SYSTEM ALERTS" badge="2 WARNINGS" badgeColor="#f59e0b" badgeBorder="rgba(245,158,11,0.4)">
      {ALERTS.map((a, i) => (
        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 0", borderBottom: i < ALERTS.length - 1 ? "1px solid #0d1a2a" : "none" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: a.color, marginTop: 5, flexShrink: 0 }} />
          <div>
            <div style={{ ...mono, fontSize: 11, color: "#e2f0fb", letterSpacing: ".5px", lineHeight: 1.5 }}>{a.text}</div>
            <div style={{ ...mono, fontSize: 9, color: "#4a7fa5", letterSpacing: "1px", marginTop: 2 }}>{a.severity} // {a.time}</div>
          </div>
        </div>
      ))}
    </Panel>
  );
}

// ─── Page header ──────────────────────────────────────────────────────────────

function PageHeader() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 20 }}>
      <div>
        <div style={{ ...mono, fontSize: 9, letterSpacing: "3px", color: "#4a7fa5", marginBottom: 6 }}>WELCOME BACK, COMMANDER</div>
        <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontSize: 22, fontWeight: 900, color: "#e2f0fb", letterSpacing: "3px" }}>
          MISSION <span style={{ color: "#38bdf8" }}>OVERVIEW</span>
          <span style={{ display: "inline-block", width: 10, height: "1em", background: "#38bdf8", verticalAlign: "middle", marginLeft: 4, animation: "mcBlink 1s step-start infinite" }} />
        </h1>
      </div>
      <div style={{ display: "flex", gap: 10 }}>
        <Link href="/dashboard/forms" style={{ ...mono, fontSize: 11, letterSpacing: "2px", color: "#4a7fa5", background: "transparent", border: "1px solid #1a3050", borderRadius: 4, padding: "9px 16px", textDecoration: "none" }}>
          VIEW FORMS
        </Link>
        <Link href="/dashboard/forms/new" style={{ ...mono, fontSize: 11, letterSpacing: "2px", color: "#050b18", background: "#38bdf8", borderRadius: 4, padding: "9px 18px", textDecoration: "none", fontWeight: 700 }}>
          + NEW FORM
        </Link>
      </div>
    </div>
  );
}

// ─── Root export ──────────────────────────────────────────────────────────────

export default function Dashboard() {
  return (
    <>
      {/* Inject keyframes once */}
      <style>{`
        @keyframes mcPulse { 0%,100%{opacity:1} 50%{opacity:.35} }
        @keyframes mcBlink { 50%{opacity:0} }
      `}</style>

      {/* Starfield + grid background */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
        backgroundImage: [
          "radial-gradient(1px 1px at 8% 12%,rgba(255,255,255,.3) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 22% 58%,rgba(255,255,255,.2) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 38% 28%,rgba(255,255,255,.3) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 55% 78%,rgba(255,255,255,.2) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 68% 18%,rgba(255,255,255,.3) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 83% 48%,rgba(255,255,255,.2) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 14% 83%,rgba(255,255,255,.3) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 58% 43%,rgba(255,255,255,.2) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 88% 73%,rgba(255,255,255,.3) 0%,transparent 100%)",
          "radial-gradient(1px 1px at 45% 5%,rgba(255,255,255,.2) 0%,transparent 100%)",
        ].join(","),
      }} />
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
        backgroundImage: "linear-gradient(rgba(56,189,248,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(56,189,248,.025) 1px,transparent 1px)",
        backgroundSize: "48px 48px",
      }} />

      {/* Page */}
      <div style={{ minHeight: "100vh", background: "#050b18", position: "relative", zIndex: 1 }}>
        <HudBar />
        <div style={{ maxWidth: 960, margin: "0 auto", padding: "22px 24px 48px" }}>
          <DashNav active="OVERVIEW" />
          <PageHeader />
          <KpiGrid />
          <ChartsRow />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 16 }}>
            <FormsPanel />
            <RecruitsPanel />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <ActivityPanel />
            <AlertsPanel />
          </div>
        </div>
        <TelemetryStrip />
      </div>
    </>
  );
}
