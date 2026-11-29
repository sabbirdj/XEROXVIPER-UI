"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ListTodo,
  Pause,
  Play,
  RotateCcw,
  Shield,
  SkipBack,
  SkipForward,
  Sparkles,
  TrendingUp,
  Volume2,
} from "lucide-react";

type Timeframe = "7D" | "30D" | "90D";

const CHART_DATA: Record<
  Timeframe,
  { total: string; delta: string; uptime: string; bars: { label: string; value: number; amount: string }[] }
> = {
  "7D": {
    total: "$14,820",
    delta: "+14.2%",
    uptime: "99.99%",
    bars: [
      { label: "Mon", value: 48, amount: "$1,640" },
      { label: "Tue", value: 64, amount: "$2,120" },
      { label: "Wed", value: 56, amount: "$1,890" },
      { label: "Thu", value: 78, amount: "$2,480" },
      { label: "Fri", value: 92, amount: "$2,960" },
      { label: "Sat", value: 71, amount: "$2,190" },
      { label: "Sun", value: 54, amount: "$1,540" },
    ],
  },
  "30D": {
    total: "$48,290",
    delta: "+18.4%",
    uptime: "99.98%",
    bars: [
      { label: "W1", value: 58, amount: "$9,840" },
      { label: "W2", value: 66, amount: "$11,120" },
      { label: "W3", value: 74, amount: "$12,450" },
      { label: "W4", value: 94, amount: "$14,880" },
      { label: "W5", value: 82, amount: "$13,100" },
      { label: "W6", value: 88, amount: "$13,920" },
      { label: "Now", value: 98, amount: "$15,610" },
    ],
  },
  "90D": {
    total: "$142,600",
    delta: "+26.9%",
    uptime: "99.99%",
    bars: [
      { label: "Jul", value: 52, amount: "$34,200" },
      { label: "Aug", value: 61, amount: "$38,900" },
      { label: "Sep", value: 73, amount: "$44,100" },
      { label: "Oct", value: 85, amount: "$51,800" },
      { label: "Nov", value: 96, amount: "$58,400" },
      { label: "Dec", value: 91, amount: "$54,900" },
      { label: "Est", value: 100, amount: "$62,000" },
    ],
  },
};

const TRACKS = [
  { title: "Midnight Glass", artist: "XeroxViper Audio", duration: 194 },
  { title: "Neon Horizon", artist: "Viper Studio", duration: 228 },
  { title: "Soft Velocity", artist: "Edge Beats", duration: 176 },
];

type TaskStatus = "todo" | "progress" | "done";

interface TaskItem {
  id: string;
  title: string;
  tag: string;
  status: TaskStatus;
}

const INITIAL_TASKS: TaskItem[] = [
  { id: "t1", title: "Layered glass navigation bar", tag: "UI", status: "done" },
  { id: "t2", title: "Interactive analytics & tooltips", tag: "Motion", status: "progress" },
  { id: "t3", title: "Vercel Edge speed check", tag: "API", status: "todo" },
];

interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  unread: boolean;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "Production Build Live",
    desc: "Deployed globally to Vercel Edge in 1.4s.",
    time: "2m ago",
    unread: true,
  },
  {
    id: "n2",
    title: "Cache Hit Ratio 99.4%",
    desc: "Static assets and API responses served from CDN.",
    time: "14m ago",
    unread: true,
  },
  {
    id: "n3",
    title: "SSL Certificate Renewed",
    desc: "xeroxviper.tech TLS 1.3 active.",
    time: "1h ago",
    unread: false,
  },
];

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function BentoShowcase() {
  // 1. Analytics state
  const [timeframe, setTimeframe] = useState<Timeframe>("30D");
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const chart = CHART_DATA[timeframe];

  // 2. Media player state
  const [trackIdx, setTrackIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progressSec, setProgressSec] = useState(64);
  const [volume, setVolume] = useState(75);
  const track = TRACKS[trackIdx];

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setProgressSec((prev) => (prev + 1 >= track.duration ? 0 : prev + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [playing, track.duration]);

  // 3. Task board state
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const cycleTask = (id: string) => {
    const order: Record<TaskStatus, TaskStatus> = {
      todo: "progress",
      progress: "done",
      done: "todo",
    };
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: order[t.status] } : t))
    );
  };
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const taskProgressPct = Math.round((doneCount / tasks.length) * 100);

  // 4. Notifications state
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const visibleNotifications = unreadOnly
    ? notifications.filter((n) => n.unread)
    : notifications;

  // 5. Security switches state
  const [switches, setSwitches] = useState({
    twoFactor: true,
    edgeCache: true,
    autoFailover: true,
    ddosShield: false,
  });
  const enabledCount = Object.values(switches).filter(Boolean).length;
  const securityScore = enabledCount * 25;

  // 6. Pricing billing cycle
  const [yearly, setYearly] = useState(true);

  return (
    <section id="showcase" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="accent-text text-xs font-semibold uppercase tracking-widest">
            Interactive Bento Gallery
          </span>
          <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Click, hover, and play with every card
          </h2>
        </div>
        <p className="max-w-md text-sm text-slate-400">
          Every widget below is live and interactive — switch timeframes, play tracks, cycle task
          states, and toggle security layers.
        </p>
      </div>

      {/* 12-Column Responsive Bento Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-6 lg:grid-cols-12">
        {/* WIDGET 1: Analytics & Revenue Card (Span 7) */}
        <div className="glass-card flex flex-col justify-between rounded-3xl p-6 md:col-span-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <TrendingUp className="accent-text h-4 w-4" />
                <span>Revenue & Traffic Overview</span>
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="font-display text-3xl font-bold text-white sm:text-4xl">
                  {chart.total}
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                  {chart.delta}
                </span>
              </div>
            </div>

            {/* Timeframe Segmented Pill */}
            <div className="glass-pill flex items-center gap-1 rounded-full p-1">
              {(["7D", "30D", "90D"] as Timeframe[]).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    timeframe === tf
                      ? "accent-bg text-slate-950 shadow-sm"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Bar Chart */}
          <div className="glass-subcard mt-6 rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
              <span>
                {hoveredBarIdx !== null
                  ? `${chart.bars[hoveredBarIdx].label}: ${chart.bars[hoveredBarIdx].amount}`
                  : "Hover any bar to inspect daily volume"}
              </span>
              <span className="font-mono-tech text-emerald-400">Uptime {chart.uptime}</span>
            </div>

            <div className="flex h-40 items-end gap-2.5 sm:gap-4">
              {chart.bars.map((bar, idx) => {
                const hovered = hoveredBarIdx === idx;
                return (
                  <div
                    key={bar.label}
                    onMouseEnter={() => setHoveredBarIdx(idx)}
                    onMouseLeave={() => setHoveredBarIdx(null)}
                    className="group flex flex-1 flex-col items-center gap-2"
                  >
                    <div className="relative flex h-32 w-full items-end overflow-hidden rounded-xl bg-white/[0.03] p-1">
                      <div
                        style={{
                          height: `${bar.value}%`,
                          background: hovered
                            ? "var(--accent-primary)"
                            : "linear-gradient(180deg, var(--accent-primary) 0%, rgba(56,189,248,0.18) 100%)",
                        }}
                        className="w-full rounded-lg transition-all duration-300"
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-400 group-hover:text-white">
                      {bar.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* WIDGET 2: Layered Glass Media Player (Span 5) */}
        <div className="glass-card flex flex-col justify-between rounded-3xl p-6 md:col-span-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Now Playing</span>
            {/* Equalizer */}
            <div className="flex h-4 items-end gap-1" aria-hidden="true">
              {[0, 1, 2, 3].map((b) => (
                <span
                  key={b}
                  style={{
                    animationDelay: `${b * 0.16}s`,
                    backgroundColor: playing ? "var(--accent-primary)" : "#475569",
                    height: playing ? "100%" : "35%",
                  }}
                  className={`w-1 rounded-full ${playing ? "eq-bar" : ""}`}
                />
              ))}
            </div>
          </div>

          {/* Album Art + Track Info */}
          <div className="my-5 flex items-center gap-4">
            <div
              style={{
                background:
                  "radial-gradient(circle at 30% 30%, var(--accent-primary), #0f172a 75%)",
                boxShadow: playing ? "0 0 32px var(--accent-glow)" : "none",
              }}
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/15 transition-shadow duration-300"
            >
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display truncate text-lg font-bold text-white">
                {track.title}
              </h3>
              <p className="truncate text-sm text-slate-400">{track.artist}</p>
            </div>
          </div>

          {/* Scrubber + Controls */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <input
                type="range"
                aria-label="Track progress"
                min={0}
                max={track.duration}
                value={progressSec}
                onChange={(e) => setProgressSec(Number(e.target.value))}
                className="glass-slider w-full"
              />
              <div className="font-mono-tech flex justify-between text-[11px] text-slate-400">
                <span>{formatTime(progressSec)}</span>
                <span>{formatTime(track.duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous track"
                  onClick={() => {
                    setTrackIdx((i) => (i - 1 + TRACKS.length) % TRACKS.length);
                    setProgressSec(0);
                  }}
                  className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition-colors hover:text-white"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={playing ? "Pause track" : "Play track"}
                  onClick={() => setPlaying((p) => !p)}
                  className="accent-bg flex h-11 w-11 items-center justify-center rounded-full text-slate-950 shadow-lg transition-transform hover:scale-105"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
                </button>
                <button
                  type="button"
                  aria-label="Next track"
                  onClick={() => {
                    setTrackIdx((i) => (i + 1) % TRACKS.length);
                    setProgressSec(0);
                  }}
                  className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-slate-300 transition-colors hover:text-white"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-slate-400" />
                <input
                  type="range"
                  aria-label="Volume"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="glass-slider w-20"
                />
              </div>
            </div>
          </div>
        </div>

        {/* WIDGET 3: Interactive Task Workflow (Span 4) */}
        <div className="glass-card flex flex-col justify-between rounded-3xl p-6 md:col-span-3 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <ListTodo className="accent-text h-4 w-4" />
                <span>Interactive Tasks</span>
              </div>
              <span className="font-mono-tech text-xs font-semibold text-white">
                {taskProgressPct}% Done
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                style={{
                  width: `${taskProgressPct}%`,
                  backgroundColor: "var(--accent-primary)",
                }}
                className="h-full rounded-full transition-all duration-300"
              />
            </div>

            <div className="space-y-2.5">
              {tasks.map((task) => {
                const badge =
                  task.status === "done"
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                    : task.status === "progress"
                      ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                      : "bg-white/[0.05] text-slate-300 border-white/10";
                const label =
                  task.status === "done"
                    ? "Done"
                    : task.status === "progress"
                      ? "In Progress"
                      : "To Do";

                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => cycleTask(task.id)}
                    className="glass-subcard flex w-full items-center justify-between gap-2 rounded-2xl p-3 text-left transition-colors hover:border-white/20"
                  >
                    <div className="min-w-0">
                      <div
                        className={`truncate text-sm font-medium ${
                          task.status === "done" ? "text-slate-400 line-through" : "text-white"
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="text-[11px] text-slate-500">Click to change status</div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge}`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* WIDGET 4: Layered Notification Stack (Span 4) */}
        <div className="glass-card flex flex-col justify-between rounded-3xl p-6 md:col-span-3 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Bell className="accent-text h-4 w-4" />
                <span>Smart Notifications</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUnreadOnly((u) => !u)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    unreadOnly
                      ? "accent-bg text-slate-950"
                      : "glass-pill text-slate-300 hover:text-white"
                  }`}
                >
                  {unreadOnly ? "Unread" : "All"}
                </button>
                <button
                  type="button"
                  aria-label="Reset notifications"
                  onClick={() => setNotifications(INITIAL_NOTIFICATIONS)}
                  className="glass-pill rounded-full p-1.5 text-slate-400 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {visibleNotifications.length === 0 ? (
                <div className="glass-subcard rounded-2xl p-6 text-center text-xs text-slate-400">
                  All caught up! Click reset to restore cards.
                </div>
              ) : (
                visibleNotifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setNotifications((prev) =>
                        prev.map((n) => (n.id === item.id ? { ...n, unread: !n.unread } : n))
                      )
                    }
                    className="glass-subcard flex w-full items-start justify-between gap-3 rounded-2xl p-3 text-left transition-colors hover:border-white/20"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {item.unread && (
                          <span className="accent-bg h-2 w-2 shrink-0 rounded-full" />
                        )}
                        <span className="truncate text-sm font-semibold text-white">
                          {item.title}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">{item.desc}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-slate-500">{item.time}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* WIDGET 5: Security & Toggle Controls (Span 4) */}
        <div className="glass-card flex flex-col justify-between rounded-3xl p-6 md:col-span-6 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Shield className="accent-text h-4 w-4" />
                <span>Protection Controls</span>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                Score {securityScore}%
              </span>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  { key: "twoFactor", label: "Two-Factor Auth" },
                  { key: "edgeCache", label: "Edge Caching" },
                  { key: "autoFailover", label: "Auto Failover" },
                  { key: "ddosShield", label: "DDoS Shield" },
                ] as const
              ).map((item) => {
                const enabled = switches[item.key];
                return (
                  <div
                    key={item.key}
                    className="glass-subcard flex items-center justify-between rounded-2xl px-3.5 py-2.5"
                  >
                    <span className="text-sm font-medium text-slate-200">{item.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={item.label}
                      onClick={() =>
                        setSwitches((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                      }
                      className={`relative h-6 w-11 rounded-full transition-colors ${
                        enabled ? "accent-bg" : "bg-white/10"
                      }`}
                    >
                      <span
                        className={`block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                          enabled ? "translate-x-6" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* WIDGET 6: Interactive Pricing / Plan Card (Full width split on bottom row) */}
        <div className="glass-card rounded-3xl p-6 md:col-span-6 lg:col-span-12">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Subscription UI Preview
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                  Save 20% Yearly
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Clean billing toggles with instant price calculation
              </h3>
              <div className="inline-flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setYearly(false)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    !yearly ? "bg-white text-slate-950" : "glass-pill text-slate-300"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setYearly(true)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    yearly ? "bg-white text-slate-950" : "glass-pill text-slate-300"
                  }`}
                >
                  Yearly
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:w-[560px]">
              <div className="glass-subcard rounded-2xl p-4">
                <div className="text-xs font-medium text-slate-400">Starter</div>
                <div className="font-display mt-1 text-2xl font-bold text-white">
                  {yearly ? "$19" : "$24"}
                  <span className="text-xs font-normal text-slate-400"> / mo</span>
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Global Edge CDN
                  </li>
                  <li className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Core UI Components
                  </li>
                </ul>
              </div>

              <div
                style={{ borderColor: "var(--accent-primary)" }}
                className="glass-subcard relative rounded-2xl border p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="accent-text text-xs font-semibold">Pro Studio</span>
                  <CheckCircle2 className="accent-text h-4 w-4" />
                </div>
                <div className="font-display mt-1 text-2xl font-bold text-white">
                  {yearly ? "$49" : "$59"}
                  <span className="text-xs font-normal text-slate-400"> / mo</span>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                  <span>Unlimited projects & priority edge</span>
                  <ArrowUpRight className="accent-text h-4 w-4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
