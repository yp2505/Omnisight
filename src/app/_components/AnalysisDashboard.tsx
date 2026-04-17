"use client";

import * as React from "react";
import ReactPlayer from "react-player";
import type { AnalysisResult } from "@/lib/analysis/types";
import {
  uploadVideo,
  pollUntilDone,
  exportReport,
} from "@/lib/api";
import { BehaviorChart } from "./BehaviorChart";
import { TranscriptPanel } from "./TranscriptPanel";
import { InsightsPanel } from "./InsightsPanel";
import { TimelineHighlights } from "./TimelineHighlights";

const ACCEPTED_TYPES = ["video/*"];

function formatTime(timeSec: number) {
  const minutes = Math.floor(timeSec / 60);
  const seconds = Math.floor(timeSec % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function AnalysisDashboard() {
  const [analysis, setAnalysis] = React.useState<AnalysisResult | null>(null);
  const [videoFile, setVideoFile] = React.useState<File | null>(null);
  const [videoUrl, setVideoUrl] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<
    "idle" | "uploading" | "processing" | "completed" | "error"
  >("idle");
  const [processingStatus, setProcessingStatus] = React.useState<string>("pending");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [exporting, setExporting] = React.useState<"json" | "pdf" | null>(null);
  const [dragActive, setDragActive] = React.useState(false);

  const playerRef = React.useRef<ReactPlayer | null>(null);

  function handleFile(newFile: File | null) {
    setVideoFile(newFile);
    setAnalysis(null);
    setStatus("idle");
    setErrorMessage(null);
    setUploadProgress(0);
  }

  async function handleUploadAndProcess() {
    if (!videoFile) return;

    setStatus("uploading");
    setErrorMessage(null);
    setUploadProgress(0);

    try {
      const uploadResult = await uploadVideo(videoFile, (pct) =>
        setUploadProgress(pct)
      );

      setVideoUrl(uploadResult.video_url);
      setStatus("processing");
      setProcessingStatus("pending");

      const finalResult = await pollUntilDone(
        uploadResult.task_id,
        2000,
        150,
        (s) => setProcessingStatus(s)
      );

      if (finalResult.result) {
        setAnalysis(finalResult.result);
        setStatus("completed");
      }
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Processing failed"
      );
    }
  }

  async function handleExport(format: "json" | "pdf") {
    if (!analysis) return;
    setExporting(format);
    try {
      const blob = await exportReport(analysis, format);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download =
        format === "pdf" ? "analysis-report.pdf" : "analysis-report.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Export failed"
      );
    } finally {
      setExporting(null);
    }
  }

  function scrubTo(timeSec: number) {
    playerRef.current?.seekTo(timeSec, "seconds");
  }

  const duration = analysis?.metadata.durationSec ?? 1;
  const timeline = analysis?.timeline ?? [];
  const transcript = analysis?.transcript ?? [];

  // Find active transcript segment
  const activeTranscriptId = React.useMemo(() => {
    const active = transcript.find(
      (seg) => currentTime >= seg.startSec && currentTime <= seg.endSec
    );
    return active?.id ?? null;
  }, [transcript, currentTime]);

  return (
    <section id="analysis-dashboard" className="mt-16 space-y-10">
      {/* Upload & Control Panel */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-sm uppercase tracking-[0.24em] text-white/50">
              Pipeline control
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-white">
              Upload and analyze your video
            </h2>
            <p className="mt-2 max-w-xl text-sm text-white/60">
              Upload a video file to extract metadata, transcribe audio, detect
              scenes, and generate timeline insights — all in real-time.
            </p>
          </div>
          {analysis && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleExport("json")}
                disabled={exporting !== null}
                className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.25em] text-white/70 transition hover:border-cyan-300/60 hover:text-white disabled:opacity-40"
              >
                {exporting === "json" ? "Exporting…" : "Export JSON"}
              </button>
              <button
                type="button"
                onClick={() => handleExport("pdf")}
                disabled={exporting !== null}
                className="rounded-full bg-cyan-500 px-5 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-900 shadow-[0_0_18px_rgba(34,211,238,0.45)] transition hover:bg-cyan-400 disabled:opacity-40"
              >
                {exporting === "pdf" ? "Exporting…" : "Export PDF"}
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
          {/* Upload Zone */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <label className="text-xs uppercase tracking-[0.24em] text-white/50">
              Video upload
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const f = e.dataTransfer.files?.[0] ?? null;
                if (f) handleFile(f);
              }}
              className={
                "mt-3 rounded-xl border-2 border-dashed p-4 transition " +
                (dragActive
                  ? "border-cyan-300/70 bg-cyan-300/10"
                  : "border-white/15 bg-white/[0.02]")
              }
            >
              <input
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm text-white/70 file:mr-4 file:rounded-full file:border-0 file:bg-cyan-400/20 file:px-4 file:py-2 file:text-xs file:font-semibold file:uppercase file:tracking-[0.2em] file:text-cyan-100"
              />
              <div className="mt-2 text-xs text-white/50">
                {videoFile
                  ? `${videoFile.name} · ${(videoFile.size / 1024 / 1024).toFixed(1)} MB`
                  : "Drop a video here or click to browse. Any video format supported."}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleUploadAndProcess}
                disabled={
                  !videoFile ||
                  status === "uploading" ||
                  status === "processing"
                }
                className="rounded-full bg-cyan-400 px-5 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-900 transition hover:bg-cyan-300 disabled:opacity-40"
              >
                {status === "uploading"
                  ? `Uploading ${uploadProgress}%`
                  : status === "processing"
                    ? "Processing…"
                    : "Upload & Analyze"}
              </button>
              {status === "completed" && (
                <button
                  type="button"
                  onClick={() => {
                    setAnalysis(null);
                    setVideoUrl(null);
                    setVideoFile(null);
                    setStatus("idle");
                  }}
                  className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.25em] text-white/70 transition hover:border-cyan-300/60"
                >
                  New upload
                </button>
              )}
            </div>
          </div>

          {/* Status Panel */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <div className="text-xs uppercase tracking-[0.24em] text-white/50">
              Status
            </div>
            <div className="mt-3 text-sm text-white/70">
              {status === "error" && errorMessage ? (
                <span className="text-rose-300">{errorMessage}</span>
              ) : status === "uploading" ? (
                <div className="space-y-2">
                  <span>Uploading video…</span>
                  <div className="h-2 w-full rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-400 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              ) : status === "processing" ? (
                <div className="flex items-center gap-3">
                  <div className="flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 [animation-delay:0ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 [animation-delay:300ms]" />
                  </div>
                  <span>
                    {processingStatus === "pending"
                      ? "Queued for processing…"
                      : "Extracting metadata, transcribing audio, detecting scenes…"}
                  </span>
                </div>
              ) : status === "completed" ? (
                <span className="text-emerald-300">
                  ✓ Analysis complete
                </span>
              ) : (
                "Upload a video to begin real-time analysis."
              )}
            </div>

            {analysis && (
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs text-white/50">
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  Duration: {analysis.metadata.durationSec}s
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  FPS: {analysis.metadata.fps}
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  Resolution: {analysis.metadata.resolution}
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  Scenes: {analysis.scenes.length}
                </div>
              </div>
            )}

            {analysis?.pipelineWarnings && analysis.pipelineWarnings.length > 0 && (
              <div className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
                <strong>Warnings:</strong>
                {analysis.pipelineWarnings.map((w, i) => (
                  <div key={i}>• {w}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Only show analysis panels when we have real data */}
      {analysis && (
        <>
          {/* Video Player + Timeline */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl">
            <p className="text-sm uppercase tracking-[0.24em] text-white/50">
              Playback
            </p>
            <h3 className="mt-2 text-xl font-semibold text-white">
              Interactive player and timeline
            </h3>

            <div className="mt-5 overflow-hidden rounded-2xl border border-white/10 bg-black/40">
              {videoUrl ? (
                <ReactPlayer
                  ref={playerRef}
                  url={videoUrl}
                  width="100%"
                  height={360}
                  controls
                  onProgress={(state) => setCurrentTime(state.playedSeconds)}
                  config={{
                    file: {
                      attributes: { crossOrigin: "anonymous" },
                    },
                  }}
                />
              ) : (
                <div className="flex h-80 items-center justify-center text-sm text-white/50">
                  No video available.
                </div>
              )}
            </div>

            {/* Timeline bar */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-center justify-between text-xs text-white/50">
                <span>0:00</span>
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
              <div className="relative mt-3 h-14 rounded-xl bg-white/[0.04]">
                <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-white/20" />
                {/* Playhead */}
                <div
                  className="absolute top-0 h-full w-[2px] bg-cyan-400/80 transition-all duration-200"
                  style={{
                    left: `${Math.min(100, (currentTime / duration) * 100)}%`,
                  }}
                />
                {timeline.slice(0, 40).map((marker, index) => (
                  <button
                    key={`${marker.timeSec}-${index}`}
                    type="button"
                    title={`${formatTime(marker.timeSec)} ${marker.title}`}
                    onClick={() => scrubTo(marker.timeSec)}
                    className="absolute top-2 -translate-x-1/2"
                    style={{
                      left: `${Math.min(100, Math.max(0, (marker.timeSec / duration) * 100))}%`,
                    }}
                  >
                    <span
                      className={`block h-8 w-[2px] ${
                        marker.category === "scene"
                          ? "bg-amber-300"
                          : marker.category === "emotion"
                            ? "bg-rose-300"
                            : "bg-cyan-300"
                      }`}
                    />
                    <span className="mt-1 block text-[10px] text-white/60">
                      {formatTime(marker.timeSec)}
                    </span>
                  </button>
                ))}
              </div>

              {/* Legend */}
              <div className="mt-3 flex gap-4 text-[10px] text-white/50">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-cyan-300" /> Topic
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-300" /> Scene
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-300" /> Emotion
                </span>
              </div>
            </div>
          </div>

          {/* Behavior Chart + Transcript */}
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <TranscriptPanel
              segments={analysis.transcript}
              currentTime={currentTime}
              onSeek={(timeSec) => scrubTo(timeSec)}
            />
            <BehaviorChart
              behaviors={analysis.behaviors}
              durationSec={analysis.metadata.durationSec}
            />
          </div>

          {/* Insights + Scene Log */}
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <InsightsPanel insights={analysis.insights} />
            <TimelineHighlights scenes={analysis.scenes} />
          </div>

          {/* Timeline Events */}
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl">
            <p className="text-sm uppercase tracking-[0.24em] text-white/50">
              Structured timeline
            </p>
            <h3 className="mt-2 text-xl font-semibold text-white">
              Key events and topic shifts
            </h3>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {analysis.timeline.map((event, index) => (
                <button
                  key={`${event.timeSec}-${index}`}
                  type="button"
                  onClick={() => scrubTo(event.timeSec)}
                  className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-left transition hover:border-cyan-300/60"
                >
                  <div className="flex items-center justify-between text-xs text-white/60">
                    <span className="uppercase tracking-[0.2em]">
                      {event.category}
                    </span>
                    <span>{formatTime(event.timeSec)}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {event.title}
                  </p>
                  <p className="mt-1 text-xs text-white/60">{event.detail}</p>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
