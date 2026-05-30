"use client"

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSignUp } from "~/hooks/api/auth";
import {useRouter} from 'next/navigation'

// ─── Validation schema ────────────────────────────────────────────────────────

const schema = z
  .object({
    callsign: z
      .string()
      .min(2, "Callsign must be at least 2 characters")
      .max(24, "Callsign too long"),
    email: z.string().email("Invalid comm channel format"),
    password: z
      .string()
      .min(8, "Access code must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[0-9]/, "Must contain at least one number"),
    confirmPassword: z.string(),
    // sector: z
    //   .enum(["deep-space", "low-orbit", "moon-base", "mars-colony"])
    //   .refine(Boolean, { message: "Select a mission sector" }),
    // clearance: z
    //   .enum(["alpha", "beta", "gamma", "delta"])
    //   .refine(Boolean, { message: "Clearance level required" }),
    agreeToTerms: z
      .boolean()
      .refine((v) => v === true, { message: "You must accept mission terms" }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Access codes do not match",
    path: ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

// ─── Static data ──────────────────────────────────────────────────────────────

const SECTORS = [
  { value: "deep-space",   label: "Deep Space"  },
  { value: "low-orbit",    label: "Low Orbit"   },
  { value: "moon-base",    label: "Moon Base"   },
  { value: "mars-colony",  label: "Mars Colony" },
] as const;

const CLEARANCE_LEVELS = [
  { value: "alpha", label: "Alpha", color: "#22c55e" },
  { value: "beta",  label: "Beta",  color: "#38bdf8" },
  { value: "gamma", label: "Gamma", color: "#f59e0b" },
  { value: "delta", label: "Delta", color: "#ef4444" },
] as const;

// ─── Shared style helpers ─────────────────────────────────────────────────────

const mono: React.CSSProperties = { fontFamily: "'Share Tech Mono', monospace" };

const inputBase: React.CSSProperties = {
  width: "100%",
  background: "transparent",
  border: "none",
  borderBottom: "1.5px solid #38bdf8",
  color: "#7dd3fc",
  ...mono,
  fontSize: 15,
  padding: "10px 0",
  outline: "none",
  letterSpacing: "1px",
};

const inputError: React.CSSProperties = {
  ...inputBase,
  borderBottomColor: "#ef4444",
  color: "#fca5a5",
};

// ─── Sub-components ───────────────────────────────────────────────────────────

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

function HudBar() {
  return (
    <div
      style={{
        background: "#080f20",
        borderBottom: "1px solid #1a3050",
        padding: "10px 24px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {(["#22c55e", "#f59e0b", "#ef4444"] as const).map((c, i) => (
          <span
            key={i}
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: c,
              display: "inline-block",
              ...(i === 0 ? { animation: "sfPulse 2s ease-in-out infinite" } : {}),
            }}
          />
        ))}
      </div>
      <span style={{ ...mono, fontSize: 10, letterSpacing: "3px", color: "#4a7fa5" }}>
        MISSION-CONTROL // RECRUIT REGISTRATION
      </span>
      <span style={{ ...mono, fontSize: 10, letterSpacing: "2px", color: "#4a7fa5" }}>
        <LiveClock />
      </span>
    </div>
  );
}

function TelemetryStrip({ step, total }: { step: number; total: number }) {
  const items = [
    { k: "STATUS", v: "ACTIVE",     c: "#22c55e" },
    { k: "FORM",   v: "RECRUIT-01", c: "#38bdf8" },
    { k: "STEP",   v: `${step} / ${total}`, c: "#38bdf8" },
    { k: "UPLINK", v: step === total ? "LINKED" : "STANDBY", c: step === total ? "#22c55e" : "#f59e0b" },
  ];
  return (
    <div
      style={{
        background: "#080f20",
        borderTop: "1px solid #1a3050",
        padding: "8px 24px",
        display: "flex",
        gap: 32,
        flexWrap: "wrap",
      }}
    >
      {items.map((t) => (
        <div key={t.k} style={{ ...mono, fontSize: 10, letterSpacing: "1px" }}>
          <span style={{ color: "#4a7fa5", marginRight: 6 }}>{t.k}</span>
          <span style={{ color: t.c }}>{t.v}</span>
        </div>
      ))}
    </div>
  );
}

function FieldWrapper({
  label,
  queryId,
  error,
  delay = 0,
  children,
}: {
  label: string;
  queryId: string;
  error?: string;
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        marginBottom: 18,
        opacity: 0,
        animation: `sfFadeUp 0.4s ease ${delay}ms forwards`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          marginBottom: 6,
        }}
      >
        <label style={{ ...mono, fontSize: 10, letterSpacing: "3px", color: "#4a7fa5", textTransform: "uppercase" }}>
          {queryId} // {label}
        </label>
        {error && (
          <span style={{ ...mono, fontSize: 10, color: "#ef4444", letterSpacing: "1px" }}>
            ⚠ {error.toUpperCase()}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

// ─── Success screen ───────────────────────────────────────────────────────────

// function SuccessScreen({ data }: { data: FormData }) {
//   return (
//     <div
//       style={{
//         minHeight: "100vh",
//         display: "flex",
//         alignItems: "center",
//         justifyContent: "center",
//         padding: 24,
//         position: "relative",
//         zIndex: 1,
//       }}
//     >
//       <div
//         style={{
//           width: "100%",
//           maxWidth: 560,
//           background: "#080f20",
//           border: "1px solid #22c55e",
//           borderRadius: 12,
//           overflow: "hidden",
//           animation: "sfFadeUp 0.5s ease forwards",
//         }}
//       >
//         <HudBar />
//         <div style={{ padding: "40px 32px", textAlign: "center" }}>
//           <div
//             style={{
//               fontFamily: "'Orbitron', sans-serif",
//               fontSize: 48,
//               fontWeight: 900,
//               color: "#22c55e",
//               marginBottom: 16,
//             }}
//           >
//             ✓
//           </div>
//           <div
//             style={{
//               fontFamily: "'Orbitron', sans-serif",
//               fontSize: 22,
//               fontWeight: 700,
//               color: "#22c55e",
//               letterSpacing: "4px",
//               marginBottom: 8,
//             }}
//           >
//             RECRUIT REGISTERED
//           </div>
//           <p style={{ ...mono, fontSize: 12, color: "#4a7fa5", letterSpacing: "2px", marginBottom: 32 }}>
//             MISSION BRIEF FILED — AWAIT FURTHER ORDERS
//           </p>

//           <div
//             style={{
//               background: "#050b18",
//               border: "1px solid #1a3050",
//               borderRadius: 8,
//               padding: 20,
//               textAlign: "left",
//             }}
//           >
//             {(
//               [
//                 ["CALLSIGN",     data.callsign],
//                 ["COMM CHANNEL", data.email],
//                 ["SECTOR",       data.sector.toUpperCase()],
//                 ["CLEARANCE",    data.clearance.toUpperCase()],
//               ] as [string, string][]
//             ).map(([k, v], i, arr) => (
//               <div
//                 key={k}
//                 style={{
//                   display: "flex",
//                   justifyContent: "space-between",
//                   padding: "6px 0",
//                   borderBottom: i < arr.length - 1 ? "1px solid #1a3050" : "none",
//                   fontSize: 12,
//                   ...mono,
//                 }}
//               >
//                 <span style={{ color: "#4a7fa5", letterSpacing: "2px" }}>{k}</span>
//                 <span style={{ color: "#38bdf8" }}>{v}</span>
//               </div>
//             ))}
//           </div>

//           <p style={{ ...mono, fontSize: 10, color: "#1e4060", marginTop: 20, letterSpacing: "1px" }}>
//             CHECK YOUR BROWSER CONSOLE FOR FULL DATA LOG
//           </p>
//         </div>
//         <TelemetryStrip step={4} total={4} />
//       </div>
//     </div>
//   );
// }

// ─── Main export ──────────────────────────────────────────────────────────────

export default function SignupForm() {

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  // const selectedSector   = watch("sector");
  // const selectedClearance = watch("clearance");
  const router = useRouter();

  const {createUserWithEmailAndPasswordAsync} = useSignUp();

  const onSubmit = async (values: FormData) => {
    console.log("Signup form values:", values);
    const { id } = await createUserWithEmailAndPasswordAsync({fullName: values.callsign, email: values.email, password: values.password});

    if(id) {
      console.log(`User created with id: ${id}`);

      router.replace('/dashboard');
    }

  };

  // if (submittedData) return <SuccessScreen data={submittedData} />;

  return (
    <>
      {/* Scoped keyframes — no globals.css needed */}
      <style>{`
        @keyframes sfFadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes sfPulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.35; }
        }
        @keyframes sfBlink {
          50% { opacity: 0; }
        }
      `}</style>

      {/* Starfield background */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          backgroundImage: [
            "radial-gradient(1px 1px at 8%  12%, rgba(255,255,255,.3) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 22% 58%, rgba(255,255,255,.2) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 38% 28%, rgba(255,255,255,.3) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 55% 78%, rgba(255,255,255,.2) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 68% 18%, rgba(255,255,255,.3) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 83% 48%, rgba(255,255,255,.2) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 14% 83%, rgba(255,255,255,.3) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 58% 43%, rgba(255,255,255,.2) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 88% 73%, rgba(255,255,255,.3) 0%, transparent 100%)",
            "radial-gradient(1px 1px at 45% 5%,  rgba(255,255,255,.2) 0%, transparent 100%)",
          ].join(","),
        }}
      />
      {/* Grid overlay */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          backgroundImage:
            "linear-gradient(rgba(56,189,248,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,.025) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Page */}
      <div
        style={{
          minHeight: "100vh",
          background: "#050b18",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          position: "relative",
          zIndex: 1,
        }}
      >
        <div style={{ width: "100%", maxWidth: 560 }}>

          {/* Page title */}
          <div
            style={{
              textAlign: "center",
              marginBottom: 32,
              opacity: 0,
              animation: "sfFadeUp 0.4s ease 0ms forwards",
            }}
          >
            <div
              style={{
                fontFamily: "'Orbitron', sans-serif",
                fontSize: 11,
                letterSpacing: "5px",
                color: "#4a7fa5",
                marginBottom: 10,
              }}
            >
              SPACE FORMS
            </div>
            <h1
              style={{
                fontFamily: "'Orbitron', sans-serif",
                fontSize: "clamp(24px, 5vw, 36px)",
                fontWeight: 900,
                color: "#e2f0fb",
                letterSpacing: "4px",
                lineHeight: 1.2,
                marginBottom: 8,
              }}
            >
              NEW USER
              <br />
              <span style={{ color: "#38bdf8" }}>REGISTRATION</span>
            </h1>
            <p style={{ ...mono, fontSize: 11, color: "#4a7fa5", letterSpacing: "2px" }}>
              COMPLETE MISSION BRIEF TO GAIN SYSTEM ACCESS
              <span
                style={{
                  display: "inline-block",
                  width: 10,
                  height: "1em",
                  background: "#38bdf8",
                  verticalAlign: "middle",
                  marginLeft: 3,
                  animation: "sfBlink 1s step-start infinite",
                }}
              />
            </p>
          </div>

          {/* Form card */}
          <div
            style={{
              background: "#080f20",
              border: "1px solid #1a3050",
              borderRadius: 12,
              overflow: "hidden",
            }}
          >
            <HudBar />

            <form onSubmit={handleSubmit(onSubmit)} style={{ padding: "28px 32px" }}>

              {/* 01 Callsign */}
              <FieldWrapper label="Callsign / Handle / Full Name" queryId="01" error={errors.callsign?.message} delay={80}>
                <input
                  {...register("callsign")}
                  placeholder="Enter your callsign..."
                  autoComplete="off"
                  style={errors.callsign ? inputError : inputBase}
                />
              </FieldWrapper>

              {/* 02 Email */}
              <FieldWrapper label="Comm Channel (Email)" queryId="02" error={errors.email?.message} delay={160}>
                <input
                  {...register("email")}
                  type="email"
                  placeholder="commander@sector.space"
                  style={errors.email ? inputError : inputBase}
                />
              </FieldWrapper>

              {/* 03 Password */}
              <FieldWrapper label="Access Code / Password" queryId="03" error={errors.password?.message} delay={240}>
                <input
                  {...register("password")}
                  type="password"
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  style={errors.password ? inputError : inputBase}
                />
              </FieldWrapper>

              {/* 04 Confirm password */}
              <FieldWrapper label="Confirm Access Code / Password" queryId="04" error={errors.confirmPassword?.message} delay={320}>
                <input
                  {...register("confirmPassword")}
                  type="password"
                  placeholder="Re-enter access code..."
                  style={errors.confirmPassword ? inputError : inputBase}
                />
              </FieldWrapper>

              {/* 05 Sector */}
              {/* <FieldWrapper label="Mission Sector" queryId="05" error={errors.sector?.message} delay={400}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 8 }}>
                  {SECTORS.map((s) => {
                    const active = selectedSector === s.value;
                    return (
                      <label
                        key={s.value}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          background: active ? "#0d1f35" : "#050b18",
                          border: `1px solid ${active ? "#38bdf8" : "#1a3050"}`,
                          borderRadius: 6,
                          padding: "12px 14px",
                          cursor: "pointer",
                          transition: "all 0.15s",
                          ...mono,
                          fontSize: 12,
                          letterSpacing: "1px",
                          color: active ? "#38bdf8" : "#4a7fa5",
                        }}
                      >
                        <input {...register("sector")} type="radio" value={s.value} style={{ display: "none" }} />
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            border: `1.5px solid ${active ? "#38bdf8" : "#1a3050"}`,
                            background: active ? "#38bdf8" : "transparent",
                            flexShrink: 0,
                          }}
                        />
                        {s.label.toUpperCase()}
                      </label>
                    );
                  })}
                </div>
              </FieldWrapper> */}

              {/* 06 Clearance */}
              {/* <FieldWrapper label="Clearance Level" queryId="06" error={errors.clearance?.message} delay={480}>
                <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                  {CLEARANCE_LEVELS.map((c) => {
                    const active = selectedClearance === c.value;
                    return (
                      <label
                        key={c.value}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          border: `1px solid ${active ? c.color : "#1a3050"}`,
                          borderRadius: 20,
                          padding: "6px 14px",
                          cursor: "pointer",
                          ...mono,
                          fontSize: 11,
                          letterSpacing: "2px",
                          color: active ? c.color : "#4a7fa5",
                          background: active ? `${c.color}18` : "transparent",
                          transition: "all 0.15s",
                        }}
                      >
                        <input {...register("clearance")} type="radio" value={c.value} style={{ display: "none" }} />
                        {c.label.toUpperCase()}
                      </label>
                    );
                  })}
                </div>
              </FieldWrapper> */}

              {/* Terms */}
              <div style={{ marginBottom: 24, opacity: 0, animation: "sfFadeUp 0.4s ease 560ms forwards" }}>
                <label style={{ display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer" }}>
                  <div style={{ position: "relative", flexShrink: 0, marginTop: 2 }}>
                    <input
                      {...register("agreeToTerms")}
                      type="checkbox"
                      style={{ opacity: 0, position: "absolute", inset: 0, cursor: "pointer" }}
                    />
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        border: `1.5px solid ${errors.agreeToTerms ? "#ef4444" : "#1a3050"}`,
                        borderRadius: 3,
                        background: "#050b18",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <span style={{ color: "#38bdf8", fontSize: 10 }}>✓</span>
                    </div>
                  </div>
                  <div>
                    <span style={{ ...mono, fontSize: 11, color: "#4a7fa5", letterSpacing: "1px", lineHeight: 1.6 }}>
                      I ACCEPT THE TERMS AND ACKNOWLEDGE THAT ALL OPERATIONS ARE CONDUCTED UNDER GALACTIC PROTOCOL 7.
                    </span>
                    {errors.agreeToTerms && (
                      <div style={{ ...mono, fontSize: 10, color: "#ef4444", marginTop: 4, letterSpacing: "1px" }}>
                        ⚠ {errors.agreeToTerms.message?.toUpperCase()}
                      </div>
                    )}
                  </div>
                </label>
              </div>

              <div style={{ borderTop: "1px solid #1a3050", marginBottom: 24 }} />

              {/* Submit */}
              <div style={{ opacity: 0, animation: "sfFadeUp 0.4s ease 640ms forwards" }}>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    width: "100%",
                    background: isSubmitting ? "#0a2236" : "#38bdf8",
                    color: isSubmitting ? "#4a7fa5" : "#050b18",
                    border: "none",
                    borderRadius: 6,
                    padding: 14,
                    ...mono,
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: "4px",
                    cursor: isSubmitting ? "not-allowed" : "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  {isSubmitting ? "TRANSMITTING..." : "INITIATE RECRUITMENT →"}
                </button>
                <p style={{ ...mono, textAlign: "center", fontSize: 10, color: "#1e4060", marginTop: 12, letterSpacing: "1px" }}>
                  ALREADY REGISTERED?{" "}
                  <span style={{ color: "#38bdf8", cursor: "pointer" }}>ACCESS MISSION PORTAL</span>
                </p>
              </div>
            </form>

            <TelemetryStrip step={1} total={1} />
          </div>

        </div>
      </div>
    </>
  );
}
