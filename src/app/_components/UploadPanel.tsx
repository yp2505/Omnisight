"use client";

import * as React from "react";
import type { AnalysisResult } from "@/lib/analysis/types";
import { uploadVideo, pollUntilDone } from "@/lib/api";

const ACCEPTED_TYPES = ["video/*"];

function formatBytes(bytes: number) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  return `${value.toFixed(1)} ${units[exponent]}`;
}

type UploadPanelProps = {
  onAnalysisReady: (analysis: AnalysisResult, videoUrl: string) => void;
};

export function UploadPanel({ onAnalysisReady }: UploadPanelProps) {
  const [dragActive, setDragActive] = React.useState(false);
  const [file, setFile] = React.useState<File | null>(null);
  const [taskId, setTaskId] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<
    "idle" | "uploading" | "polling" | "error" | "done"
  >("idle");
  const [processingStatus, setProcessingStatus] = React.useState<string>("pending");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = React.useState(0);

  function handleFile(newFile: File | null) {
    setFile(newFile);
    setTaskId(null);
    setStatus("idle");
    setErrorMessage(null);
  }

  async function handleUpload() {
    if (!file) return;

    setStatus("uploading");
    setErrorMessage(null);
    setUploadProgress(0);

    try {
      const uploadResult = await uploadVideo(file, (pct) => setUploadProgress(pct));

      setTaskId(uploadResult.task_id);
      setStatus("polling");
      setProcessingStatus("pending");

      const finalResult = await pollUntilDone(
        uploadResult.task_id,
        2000,
        150,
        (s) => setProcessingStatus(s)
      );

      if (finalResult.result) {
        onAnalysisReady(finalResult.result, uploadResult.video_url);
        setStatus("done");
      }
    } catch (error) {
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Upload failed");
    }
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl">
      <p className="text-sm uppercase tracking-[0.24em] text-white/50">Upload</p>
      <h2 className="mt-2 text-2xl font-semibold text-white">Drag and drop a video</h2>
      <p className="mt-2 text-sm text-white/60">
        Upload your video for real-time analysis — metadata extraction, transcription, scene detection.
      </p>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          const droppedFile = event.dataTransfer.files?.[0] ?? null;
          handleFile(droppedFile);
        }}
        className={
          "mt-5 rounded-2xl border-2 border-dashed p-6 transition " +
          (dragActive ? "border-cyan-300/70 bg-cyan-300/10" : "border-white/15 bg-white/[0.02]")
        }
      >
        <input
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
          className="w-full text-sm text-white/70 file:mr-4 file:rounded-full file:border-0 file:bg-cyan-400/20 file:px-4 file:py-2 file:text-xs file:font-semibold file:uppercase file:tracking-[0.2em] file:text-cyan-100"
        />
        <div className="mt-4 text-xs text-white/50">
          {file ? `${file.name} · ${formatBytes(file.size)}` : "Drop a video here or click to browse. Any video format supported."}
        </div>
      </div>

      {/* Upload progress bar */}
      {status === "uploading" && (
        <div className="mt-4">
          <div className="h-2 w-full rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-sky-400 transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <span className="mt-1 block text-xs text-cyan-200">
            Uploading: {uploadProgress}%
          </span>
        </div>
      )}

      {/* Processing status */}
      {status === "polling" && (
        <div className="mt-4 flex items-center gap-3 text-xs text-cyan-200">
          <div className="flex gap-1">
            <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 [animation-delay:0ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-400 [animation-delay:300ms]" />
          </div>
          <span>
            {processingStatus === "pending"
              ? "Queued for processing…"
              : "Extracting metadata, transcribing, detecting scenes…"}
          </span>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleUpload}
          disabled={!file || status === "uploading" || status === "polling"}
          className="rounded-full bg-cyan-400 px-5 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-900 transition hover:bg-cyan-300 disabled:opacity-40"
        >
          {status === "uploading"
            ? "Uploading…"
            : status === "polling"
              ? "Processing…"
              : "Start Analysis"}
        </button>

        {taskId ? (
          <span className="text-xs text-white/50">Task: {taskId.slice(0, 12)}…</span>
        ) : null}
      </div>

      {status === "error" && errorMessage ? (
        <div className="mt-3 text-xs text-rose-200">{errorMessage}</div>
      ) : null}
      {status === "done" ? (
        <div className="mt-3 text-xs text-emerald-200">✓ Processing complete — scroll down for results.</div>
      ) : null}
    </div>
  );
}