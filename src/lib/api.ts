/**
 * Centralized API client for communicating with the FastAPI backend.
 * All frontend components use this instead of calling fetch directly.
 */

import type { AnalysisResult } from "@/lib/analysis/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type UploadResponse = {
  task_id: string;
  analysis_id: string;
  status: string;
  video_url: string;
};

export type StatusResponse = {
  task_id: string;
  status: "pending" | "processing" | "completed" | "failed";
  result: AnalysisResult | null;
};

export type VideoSummary = {
  id: string;
  task_id: string;
  file_name: string;
  status: string;
  created_at: string | null;
  has_result: boolean;
};

/* ------------------------------------------------------------------ */
/*  Upload                                                             */
/* ------------------------------------------------------------------ */

export function uploadVideo(
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/upload`);

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      onProgress?.(Math.round((event.loaded / event.total) * 100));
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as { detail?: string };
          reject(new Error(parsed.detail || `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
        return;
      }

      try {
        resolve(JSON.parse(xhr.responseText) as UploadResponse);
      } catch {
        reject(new Error("Invalid upload response"));
      }
    };

    xhr.send(formData);
  });
}

/* ------------------------------------------------------------------ */
/*  Poll status                                                        */
/* ------------------------------------------------------------------ */

export async function pollStatus(taskId: string): Promise<StatusResponse> {
  const response = await fetch(`${API_BASE}/status/${taskId}`);
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error((error as { detail?: string }).detail || "Status check failed");
  }
  return (await response.json()) as StatusResponse;
}

/**
 * Poll until the task reaches "completed" or "failed".
 * Resolves with the final StatusResponse.
 */
export async function pollUntilDone(
  taskId: string,
  intervalMs = 2000,
  maxAttempts = 150,
  onStatus?: (status: string) => void
): Promise<StatusResponse> {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const data = await pollStatus(taskId);
    onStatus?.(data.status);

    if (data.status === "completed" && data.result) {
      return data;
    }
    if (data.status === "failed") {
      throw new Error("Video processing failed on  the server");
    }

    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error("Processing timed out");
}

/* ------------------------------------------------------------------ */
/*  List videos                                                        */
/* ------------------------------------------------------------------ */

export async function listVideos(): Promise<VideoSummary[]> {
  const response = await fetch(`${API_BASE}/videos`);
  if (!response.ok) return [];
  return (await response.json()) as VideoSummary[];
}

/* ------------------------------------------------------------------ */
/*  Export report                                                       */
/* ------------------------------------------------------------------ */

export async function exportReport(
  analysis: AnalysisResult,
  format: "json" | "pdf"
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ analysis, format }),
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(
      (payload as { detail?: string } | null)?.detail || "Report export failed"
    );
  }

  return response.blob();
}
