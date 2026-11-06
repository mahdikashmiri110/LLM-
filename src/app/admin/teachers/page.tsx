import { Suspense } from "react";
import { listTeachers } from "@/features/users";
import { SubmitButton } from "@/components/submit-button";
import { createTeacherAction, removeUserAction } from "../actions";

const ERROR_MESSAGES: Record<string, string> = {
  "email-exists": "A user with that email already exists.",
  "cannot-remove-admin": "The admin account cannot be removed.",
};
const SUCCESS_MESSAGES: Record<string, string> = {
  created: "Teacher created.",
  removed: "Teacher removed.",
};

async function Banner({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const { error, success } = await searchParams;
  if (error) {
    return (
      <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        {ERROR_MESSAGES[error] ?? decodeURIComponent(error)}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">
        {SUCCESS_MESSAGES[success] ?? "Done."}
      </p>
    );
  }
  return null;
}

export default async function TeachersPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const teachers = await listTeachers();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Teachers</h1>

      <Suspense fallback={null}>
        <Banner searchParams={searchParams} />
      </Suspense>

      <form
        action={createTeacherAction}
        className="flex flex-wrap items-end gap-2 rounded-md border border-neutral-200 bg-white p-4"
      >
        <input name="name" placeholder="First name" required className="rounded-md border border-neutral-300 px-2 py-1 text-sm" />
        <input name="lastName" placeholder="Last name" required className="rounded-md border border-neutral-300 px-2 py-1 text-sm" />
        <input name="email" type="email" placeholder="Email" required className="rounded-md border border-neutral-300 px-2 py-1 text-sm" />
        <input name="password" type="password" placeholder="Password" required minLength={8} className="rounded-md border border-neutral-300 px-2 py-1 text-sm" />
        <SubmitButton
          pendingText="Adding…"
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Add teacher
        </SubmitButton>
      </form>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-neutral-500">
            <th className="py-2">Name</th>
            <th className="py-2">Email</th>
            <th className="py-2">Projects</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {teachers.map((t) => (
            <tr key={t.id} className="border-b border-neutral-100">
              <td className="py-2">
                {t.name} {t.lastName}
              </td>
              <td className="py-2">{t.email}</td>
              <td className="py-2">{t.projectCount}</td>
              <td className="py-2 text-right">
                <form action={removeUserAction} className="inline-flex items-center gap-2">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="redirectTo" value="/admin/teachers" />
                  <span className="text-xs text-neutral-400">
                    {t.projectCount > 0 ? "Deletes their projects too — cannot be undone." : "Cannot be undone."}
                  </span>
                  <SubmitButton pendingText="Removing…" className="text-red-600 hover:underline disabled:opacity-50">
                    Remove
                  </SubmitButton>
                </form>
              </td>
            </tr>
          ))}
          {teachers.length === 0 && (
            <tr>
              <td colSpan={4} className="py-4 text-center text-neutral-400">
                No teachers yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
