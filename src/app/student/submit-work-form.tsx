"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { requestUploadUrlAction, submitWorkAction } from "./actions";

// Uploads go straight from the browser to R2 via a presigned URL so large files
// never hit our server's body limits. XMLHttpRequest instead of fetch because
// fetch can't report upload progress.
function uploadWithProgress(url: string, file: File, contentType: string, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error("Upload failed (network error)"));
    xhr.send(file);
  });
}

export function SubmitWorkForm({ projectId, maxFileBytes }: { projectId: number; maxFileBytes: number }) {
  const [error, setError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false); // waiting for the upload URL
  const [progress, setProgress] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  // A ref, not state: two fast clicks both run before React re-renders, so
  // only a synchronously updated flag reliably blocks the second one.
  const inFlight = useRef(false);
  const busy = preparing || progress !== null || isPending;
  const maxMb = maxFileBytes / 1024 / 1024;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      await submit(new FormData(event.currentTarget));
    } finally {
      inFlight.current = false;
    }
  }

  async function submit(formData: FormData) {
    setError(null);

    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      setError("A file is required.");
      return;
    }
    if (file.size > maxFileBytes) {
      setError(`File is too large (max ${maxMb} MB).`);
      return;
    }

    const contentType = file.type || "application/octet-stream";
    setPreparing(true); // disables the button while the upload URL is fetched
    let result: Awaited<ReturnType<typeof requestUploadUrlAction>>;
    try {
      result = await requestUploadUrlAction({ projectId, fileName: file.name, contentType, size: file.size });
    } catch {
      setError("Could not start the upload. Please refresh the page and try again.");
      return;
    } finally {
      setPreparing(false);
    }
    if ("error" in result) {
      setError(result.error);
      return;
    }

    setProgress(0);
    try {
      await uploadWithProgress(result.uploadUrl, file, contentType, setProgress);
    } catch (e) {
      setProgress(null);
      setError(e instanceof Error ? e.message : "Upload failed.");
      return;
    }

    formData.delete("file");
    formData.set("fileKey", result.key);
    // submitWorkAction redirects back with ?success / ?error, same as before.
    startTransition(async () => {
      await submitWorkAction(formData);
      setProgress(null);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-md border border-neutral-200 bg-white p-4">
      <input type="hidden" name="projectId" value={projectId} />
      <h2 className="text-lg font-medium text-neutral-900">Submit your work</h2>
      {error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <label className="flex flex-col gap-1 text-sm text-neutral-700">
        Submission title
        <input name="title" required className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-neutral-700">
        Field of study
        <input name="fieldOfStudy" className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900" />
      </label>
      <label className="flex flex-col gap-1 text-sm text-neutral-700">
        File (max {maxMb} MB)
        <input type="file" name="file" required className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900" />
      </label>
      {progress !== null && (
        <div className="flex items-center gap-2 text-sm text-neutral-600">
          <progress value={progress} max={100} className="h-2 flex-1" />
          <span>{progress === 100 ? "Finishing…" : `${progress}%`}</span>
        </div>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {busy ? "Submitting…" : "Submit"}
      </button>
    </form>
  );
}
