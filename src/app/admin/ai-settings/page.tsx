import { Suspense } from "react";
import { getAiSettings } from "@/features/ai";
import { SubmitButton } from "@/components/submit-button";
import { updateAiSettingsAction } from "../actions";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

async function Banner({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error, success } = await searchParams;
  if (error) {
    return (
      <p role="alert" className="alert alert-error">
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="alert alert-success">
        Settings saved.
      </p>
    );
  }
  return null;
}

export default async function AiSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const settings = await getAiSettings();

  return (
    <div className="flex max-w-md flex-col gap-6">
      <h1 className="h1">AI settings</h1>

      <Suspense fallback={null}>
        <Banner searchParams={searchParams} />
      </Suspense>

      <form
        action={updateAiSettingsAction}
        className="flex flex-col gap-4 rounded-md border border-line bg-surface p-4"
      >
        <label className="flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" name="aiEnabled" defaultChecked={settings.aiEnabled} className="h-4 w-4" />
          Enable AI help &amp; AI feedback site-wide
        </label>
        <label className="field">
          Active AI model
          <input
            name="aiModel"
            defaultValue={settings.aiModel ?? ""}
            placeholder="e.g. openai/gpt-oss-20b"
            className="input"
          />
        </label>
        <SubmitButton className="btn btn-primary">
          Save
        </SubmitButton>
      </form>
    </div>
  );
}
