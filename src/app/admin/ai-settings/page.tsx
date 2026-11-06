import { Suspense } from "react";
import { getAiSettings } from "@/features/ai";
import { SubmitButton } from "@/components/submit-button";
import { updateAiSettingsAction } from "../actions";

async function Banner({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error, success } = await searchParams;
  if (error) {
    return (
      <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        {decodeURIComponent(error)}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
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
      <h1 className="text-2xl font-semibold text-neutral-900">AI Settings</h1>

      <Suspense fallback={null}>
        <Banner searchParams={searchParams} />
      </Suspense>

      <form
        action={updateAiSettingsAction}
        className="flex flex-col gap-4 rounded-md border border-neutral-200 bg-white p-4"
      >
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input type="checkbox" name="aiEnabled" defaultChecked={settings.aiEnabled} className="h-4 w-4" />
          Enable AI help &amp; AI feedback site-wide
        </label>
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Active AI model
          <input
            name="aiModel"
            defaultValue={settings.aiModel ?? ""}
            placeholder="e.g. openai/gpt-oss-20b"
            className="rounded-md border border-neutral-300 px-3 py-2 text-neutral-900"
          />
        </label>
        <SubmitButton className="rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
          Save
        </SubmitButton>
      </form>
    </div>
  );
}
