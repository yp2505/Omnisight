"use client";

import { Show } from "@clerk/nextjs";
import Link from "next/link";
import { useState, useEffect } from "react";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProfileMenu } from "@/components/ProfileMenu";
import { AnalysisDashboard } from "./_components/AnalysisDashboard";

const MODULES = [
  {
    title: "Real-time video processing",
    text: "FFmpeg extracts metadata, detects scene boundaries, and converts audio for transcription in seconds.",
  },
  {
    title: "Whisper AI transcription",
    text: "OpenAI Whisper generates timestamped, word-level transcripts seamlessly aligned with precise scene cuts.",
  },
  {
    title: "Actionable insights",
    text: "Speaking pace analysis, sentiment scoring, engagement detection, and comprehensive policy violation flagging.",
  },
  {
    title: "Immersive playback",
    text: "Correlate behavioral signals instantly with our interactive timeline player and synchronized transcript.",
  }
];

export default function Home() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % MODULES.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  const slideVariants: Variants = {
    enter: { opacity: 0, x: 20 },
    center: { zIndex: 1, x: 0, opacity: 1 },
    exit: { zIndex: 0, x: -20, opacity: 0 }
  };

  return (
    <div className="relative min-h-screen overflow-hidden text-[var(--app-fg)]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-10%] top-[-20%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle_at_center,_rgba(34,211,238,0.35),_transparent_70%)] blur-2xl" />
        <div className="absolute right-[-15%] top-[10%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle_at_center,_rgba(16,185,129,0.25),_transparent_65%)] blur-2xl" />
        <div className="absolute bottom-[-25%] left-[25%] h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle_at_center,_rgba(56,189,248,0.22),_transparent_70%)] blur-2xl" />
      </div>

      <motion.nav
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 flex items-center justify-between px-6 py-6 max-w-6xl mx-auto w-full"
      >
        <div className="font-bold text-lg tracking-[0.4em] text-white flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-400 to-emerald-400 flex items-center justify-center shadow-lg shadow-cyan-500/20">
             <span className="text-black font-black text-xl tracking-tight">O</span>
          </div>
          OMNISIGHT
        </div>
        <div className="flex items-center gap-6">
          <ThemeToggle />

          <Show when="signed-in">
            <Link
              href="/dashboard"
              className="text-sm font-medium text-white/70 hover:text-white transition-colors"
            >
              Dashboard
            </Link>
            <ProfileMenu />
          </Show>

          <Show when="signed-out">
            <Link
              href="/sign-in"
              className="text-sm font-medium text-white/70 hover:text-white transition-colors"
            >
              Sign in
            </Link>
          </Show>
        </div>
      </motion.nav>

      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-col px-6 pb-20">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="grid gap-10 lg:grid-cols-[1fr_1fr] mt-8 mb-12"
        >
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-10 backdrop-blur-xl shadow-2xl flex flex-col justify-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
            <div className="inline-flex max-w-max items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-[11px] uppercase tracking-[0.3em] text-cyan-200/80 mb-8">
              OmniSight Intelligence
            </div>
            <h1 className="text-5xl font-extrabold tracking-tight text-white leading-tight">
              Unlock the truth in
              <span className="block mt-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-400 to-emerald-300">
                every dimension
              </span>
            </h1>
            <p className="mt-6 text-lg text-white/70 leading-relaxed max-w-md">
              Upload any video format. Instantly extract metadata, word-level Whisper transcripts, precise scene cuts, and emotional insights processed entirely in real-time.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="#analysis-dashboard"
                className="rounded-full bg-cyan-400 px-8 py-3.5 text-sm font-semibold uppercase tracking-[0.25em] text-slate-900 shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:bg-cyan-300 transition hover:scale-105 active:scale-95"
              >
                Start analysis
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-10 backdrop-blur-xl flex flex-col relative min-h-[400px]">
             <div className="text-xs uppercase tracking-[0.24em] text-white/50 mb-auto">Capabilities Array</div>
             <div className="relative flex-1 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="absolute inset-0 flex flex-col justify-center"
                  >
                    <div className="text-4xl font-black text-white/10 absolute -top-4 -left-4 pointer-events-none tabular-nums">0{activeSlide + 1}</div>
                    <h3 className="text-2xl font-bold text-white relative z-10">{MODULES[activeSlide].title}</h3>
                    <p className="mt-4 text-base text-white/60 leading-relaxed relative z-10">{MODULES[activeSlide].text}</p>
                  </motion.div>
                </AnimatePresence>
             </div>
             <div className="flex items-center gap-3 mt-auto pt-8">
               {MODULES.map((_, i) => (
                 <button
                   key={i}
                   onClick={() => setActiveSlide(i)}
                   className={`h-1.5 rounded-full transition-all duration-500 ease-out ${i === activeSlide ? 'w-8 bg-cyan-400' : 'w-2 bg-white/20 hover:bg-white/40'}`}
                   aria-label={`Go to slide ${i + 1}`}
                 />
               ))}
             </div>
          </div>
        </motion.section>

        <AnalysisDashboard />
      </main>
    </div>
  );
}