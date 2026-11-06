"use client";

import { useActionState } from "react";
import { askAiForHelpAction, type AskAiState } from "./actions";

const initialState: AskAiState = {};

export function AiHelpWidget({ submissionId }: { submissionId: number }) {
  const [state, formAction, isPending] = useActionState(askAiForHelpAction, initialState);

  return (
    <div className="rounded-md border border-violet-200 bg-violet-50 p-4">
      <h2 className="text-sm font-medium text-violet-700">Ask AI for help</h2>
      <form action={formAction} className="mt-2 flex flex-col gap-2">
        <input type="hidden" name="submissionId" value={submissionId} />
        <textarea
          name="prompt"
          required
          rows={3}
          placeholder="Ask a question about your submission..."
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-900"
        />
        <button
          type="submit"
          disabled={isPending}
          className="self-start rounded-md bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-50"
        >
          {isPending ? "Asking…" : "Ask"}
        </button>
      </form>
      {state.error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.answer && (
        <div className="mt-2 whitespace-pre-wrap rounded-md bg-white p-3 text-sm text-neutral-900">
          {state.answer}
        </div>
      )}
    </div>
  );
}
