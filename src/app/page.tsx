"use client";

import React, { useMemo, useState } from "react";

type Mode = "RX" | "TX";
type ControlMode = "User" | "Computer";

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function formatHz(hz: number) {
  // Display like 145.500 MHz (3 decimals) when >= 1 MHz, else show kHz/Hz nicely.
  if (hz >= 1_000_000) return `${(hz / 1_000_000).toFixed(3)} MHz`;
  if (hz >= 1_000) return `${(hz / 1_000).toFixed(3)} kHz`;
  return `${hz.toFixed(0)} Hz`;
}

function formatHzWithSeparators(hz: number) {
  return `${Math.round(hz).toLocaleString()} Hz`;
}

function nowStamp() {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function Page() {
  // --- Simulated “radio” state ---
  const [frequencyHz, setFrequencyHz] = useState<number>(145_500_000);
  const [mode, setMode] = useState<Mode>("RX");
  const [controlMode, setControlMode] = useState<ControlMode>("User");
  const [stepHz, setStepHz] = useState<number>(10_000);
  const [channel, setChannel] = useState<number>(7);

  const [connected, setConnected] = useState<boolean>(true); // simulated
  const [log, setLog] = useState<Array<{ t: string; msg: string }>>([
    { t: nowStamp(), msg: "UI booted (simulation mode)" },
    { t: nowStamp(), msg: "Connected: SIM_DEVICE_01" },
    { t: nowStamp(), msg: `SET FREQ ${formatHzWithSeparators(145_500_000)} (OK)` },
    { t: nowStamp(), msg: "SET MODE RX (/TXEN=HIGH) (OK)" },
  ]);

  // Optional constraints (change to match your band if you want)
  const F_MIN = 1_000_000;     // 1 MHz
  const F_MAX = 500_000_000;   // 500 MHz

  const txenLevel = useMemo(() => (mode === "TX" ? "LOW" : "HIGH"), [mode]);

  function pushLog(msg: string) {
    setLog((prev) => [{ t: nowStamp(), msg }, ...prev].slice(0, 30));
  }

  function applyFrequency(nextHz: number) {
    const clamped = clamp(nextHz, F_MIN, F_MAX);
    setFrequencyHz(clamped);
    pushLog(`SET FREQ ${formatHzWithSeparators(clamped)} (OK)`);
  }

  function nudge(delta: number) {
    applyFrequency(frequencyHz + delta);
  }

  function setModeSafe(next: Mode) {
    if (next === mode) return;

    // Tiny “safety” for TX so it feels legit but not annoying
    if (next === "TX") {
      const ok = window.confirm("Switch to TX mode? (Simulation only)");
      if (!ok) return;
    }

    setMode(next);
    pushLog(`SET MODE ${next} (/TXEN=${next === "TX" ? "LOW" : "HIGH"}) (OK)`);
  }

  function toggleConnection() {
    setConnected((c) => {
      const next = !c;
      pushLog(next ? "Connected: SIM_DEVICE_01" : "Disconnected");
      return next;
    });
  }

  function randomizeSlightly() {
    // Tiny simulated drift just to show movement (optional)
    const drift = Math.floor((Math.random() - 0.5) * 80); // +/- 40 Hz
    const next = clamp(frequencyHz + drift, F_MIN, F_MAX);
    setFrequencyHz(next);
    pushLog(`MEAS UPDATE: ${formatHzWithSeparators(next)} (drift ${drift >= 0 ? "+" : ""}${drift} Hz)`);
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-6xl px-5 py-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm text-zinc-400">FLRTRX</div>
            <h1 className="text-2xl font-semibold tracking-tight">Control Panel</h1>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={[
                "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm",
                connected ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200" : "border-zinc-700 bg-zinc-900 text-zinc-300",
              ].join(" ")}
            >
              <span className={["h-2 w-2 rounded-full", connected ? "bg-emerald-400" : "bg-zinc-500"].join(" ")} />
              {connected ? "Connected" : "Disconnected"} · Simulation
            </div>

            <button
              onClick={toggleConnection}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800 active:scale-[0.99] transition"
            >
              {connected ? "Disconnect" : "Connect"}
            </button>
          </div>
        </div>

        {/* Main grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Left: Primary controls */}
          <div className="lg:col-span-2 space-y-4">
            {/* Frequency Card */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-zinc-400">Current Frequency</div>
                  <div className="mt-1 text-4xl font-semibold tracking-tight">
                    {formatHz(frequencyHz)}
                  </div>
                  <div className="mt-2 text-sm text-zinc-400">{formatHzWithSeparators(frequencyHz)}</div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm">
                    Mode: <span className="font-medium">{mode}</span>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm">
                    /TXEN: <span className="font-medium">{txenLevel}</span>
                  </div>
                </div>
              </div>

              {/* Frequency input + stepper */}
              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="md:col-span-2">
                  <label className="text-sm text-zinc-400">Set Frequency (Hz)</label>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="number"
                      value={frequencyHz}
                      onChange={(e) => setFrequencyHz(Number(e.target.value))}
                      onBlur={() => applyFrequency(frequencyHz)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-zinc-100 outline-none focus:ring-2 focus:ring-zinc-600"
                      min={F_MIN}
                      max={F_MAX}
                      step={1}
                    />
                    <button
                      onClick={() => applyFrequency(frequencyHz)}
                      className="rounded-xl border border-zinc-800 bg-zinc-100 px-4 py-3 text-sm font-medium text-zinc-900 hover:bg-white active:scale-[0.99] transition"
                    >
                      Apply
                    </button>
                  </div>
                  <div className="mt-2 text-xs text-zinc-500">
                    Range: {formatHz(F_MIN)} – {formatHz(F_MAX)}
                  </div>
                </div>

                <div>
                  <label className="text-sm text-zinc-400">Step Size</label>
                  <select
                    value={stepHz}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setStepHz(next);
                      pushLog(`SET STEP ${formatHzWithSeparators(next)} (OK)`);
                    }}
                    className="mt-2 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-zinc-100 outline-none focus:ring-2 focus:ring-zinc-600"
                  >
                    <option value={1_000}>1,000 Hz</option>
                    <option value={10_000}>10,000 Hz</option>
                    <option value={100_000}>100,000 Hz</option>
                    <option value={1_000_000}>1,000,000 Hz</option>
                  </select>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => nudge(-stepHz)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 hover:bg-zinc-800 active:scale-[0.99] transition"
                    >
                      − Step
                    </button>
                    <button
                      onClick={() => nudge(stepHz)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 hover:bg-zinc-800 active:scale-[0.99] transition"
                    >
                      + Step
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Mode + Control Mode Card */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* RX/TX segmented */}
                <div className="md:col-span-1">
                  <div className="text-sm text-zinc-400">TX/RX</div>
                  <div className="mt-2 inline-flex w-full rounded-xl border border-zinc-800 bg-zinc-900 p-1">
                    <button
                      onClick={() => setModeSafe("RX")}
                      className={[
                        "flex-1 rounded-lg px-4 py-2 text-sm transition",
                        mode === "RX" ? "bg-zinc-100 text-zinc-900" : "text-zinc-200 hover:bg-zinc-800",
                      ].join(" ")}
                    >
                      RX
                    </button>
                    <button
                      onClick={() => setModeSafe("TX")}
                      className={[
                        "flex-1 rounded-lg px-4 py-2 text-sm transition",
                        mode === "TX" ? "bg-zinc-100 text-zinc-900" : "text-zinc-200 hover:bg-zinc-800",
                      ].join(" ")}
                    >
                      TX
                    </button>
                  </div>
                  <div className="mt-2 text-xs text-zinc-500">
                    Acceptance: /TXEN LOW = TX, HIGH = RX (shown above)
                  </div>
                </div>

                {/* Control Mode */}
                <div className="md:col-span-1">
                  <div className="text-sm text-zinc-400">Control Source</div>
                  <div className="mt-2 inline-flex w-full rounded-xl border border-zinc-800 bg-zinc-900 p-1">
                    <button
                      onClick={() => {
                        setControlMode("User");
                        pushLog("SET CONTROL User (OK)");
                      }}
                      className={[
                        "flex-1 rounded-lg px-4 py-2 text-sm transition",
                        controlMode === "User" ? "bg-zinc-100 text-zinc-900" : "text-zinc-200 hover:bg-zinc-800",
                      ].join(" ")}
                    >
                      User
                    </button>
                    <button
                      onClick={() => {
                        setControlMode("Computer");
                        pushLog("SET CONTROL Computer (OK)");
                      }}
                      className={[
                        "flex-1 rounded-lg px-4 py-2 text-sm transition",
                        controlMode === "Computer" ? "bg-zinc-100 text-zinc-900" : "text-zinc-200 hover:bg-zinc-800",
                      ].join(" ")}
                    >
                      Computer
                    </button>
                  </div>
                  <div className="mt-2 text-xs text-zinc-500">
                    (Simulated) indicates whether UI or PC is “driving” commands.
                  </div>
                </div>

                {/* Optional Channel */}
                <div className="md:col-span-1">
                  <div className="text-sm text-zinc-400">Channel (optional)</div>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="number"
                      value={channel}
                      onChange={(e) => setChannel(Number(e.target.value))}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-zinc-100 outline-none focus:ring-2 focus:ring-zinc-600"
                      min={1}
                      step={1}
                    />
                    <button
                      onClick={() => pushLog(`SET CH ${channel} (OK)`)}
                      className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 hover:bg-zinc-800 active:scale-[0.99] transition"
                    >
                      Set
                    </button>
                  </div>
                  <div className="mt-2 text-xs text-zinc-500">
                    Keep if you want. Safe to remove for minimal demo.
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={randomizeSlightly}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800 active:scale-[0.99] transition"
                >
                  Simulate Drift
                </button>
                <button
                  onClick={() => {
                    setLog([{ t: nowStamp(), msg: "Log cleared" }]);
                  }}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800 active:scale-[0.99] transition"
                >
                  Clear Log
                </button>
              </div>
            </div>
          </div>

          {/* Right: Command Log */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-zinc-400">Command Log</div>
                <div className="text-xs text-zinc-500">Newest on top · capped at 30</div>
              </div>
              <div className="text-xs text-zinc-500">{connected ? "SIM_DEVICE_01" : "—"}</div>
            </div>

            <div className="mt-4 space-y-2">
              {log.map((entry, idx) => (
                <div
                  key={`${entry.t}-${idx}`}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-3 py-2"
                >
                  <div className="text-[11px] text-zinc-500">{entry.t}</div>
                  <div className="mt-1 text-sm text-zinc-200">{entry.msg}</div>
                </div>
              ))}
            </div>

 
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-xs text-zinc-500">
          Built for demo-mode only · No hardware required · Minimal UI: Frequency + RX/TX + Control Source
        </div>
      </div>
    </div>
  );
}
