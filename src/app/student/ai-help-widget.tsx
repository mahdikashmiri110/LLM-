"use client";

import { useActionState } from "react";
import { askAiForHelpAction, type AskAiState } from "./actions";

const initialState: AskAiState = {};

export function AiHelpWidget({ submissionId }: { submissionId: number }) {
  const [state, formAction, isPending] = useActionState(askAiForHelpAction, initialState);

  return (
    <div className="panel border-sky/30 bg-sky-tint">
      <h2 className="text-sm font-semibold text-sky-ink">Ask AI for help</h2>
      <form action={formAction} className="mt-2 flex flex-col gap-2">
        <input type="hidden" name="submissionId" value={submissionId} />
        <textarea
          name="prompt"
          required
          rows={3}
          placeholder="Ask a question about your submission..."
          className="rounded-md border border-line-strong px-3 py-2 text-sm text-ink"
        />
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-primary btn-sm self-start"
        >
          {isPending ? "Asking…" : "Ask"}
        </button>
      </form>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-clay">
          {state.error}
        </p>
      )}
      {state.answer && (
        <div className="mt-2 whitespace-pre-wrap rounded-md bg-surface p-3 text-sm text-ink">
          {state.answer}
        </div>
      )}
    </div>
  );
}
