import { Suspense } from "react";
import { listStudents } from "@/features/users";
import { SubmitButton } from "@/components/submit-button";
import { createStudentAction, removeUserAction } from "../actions";

const ERROR_MESSAGES: Record<string, string> = {
  "email-exists": "A user with that email already exists.",
  "cannot-remove-admin": "The admin account cannot be removed.",
};
const SUCCESS_MESSAGES: Record<string, string> = {
  created: "Student created.",
  removed: "Student removed.",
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

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string }>;
}) {
  const students = await listStudents();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Students</h1>

      <Suspense fallback={null}>
        <Banner searchParams={searchParams} />
      </Suspense>

      <form
        action={createStudentAction}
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
          Add student
        </SubmitButton>
      </form>

      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-neutral-500">
            <th className="py-2">Name</th>
            <th className="py-2">Email</th>
            <th className="py-2">Submissions</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id} className="border-b border-neutral-100">
              <td className="py-2">
                {s.name} {s.lastName}
              </td>
              <td className="py-2">{s.email}</td>
              <td className="py-2">{s.submissionCount}</td>
              <td className="py-2 text-right">
                <form action={removeUserAction} className="inline-flex items-center gap-2">
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="redirectTo" value="/admin/students" />
                  <span className="text-xs text-neutral-400">
                    {s.submissionCount > 0 ? "Deletes their submissions too — cannot be undone." : "Cannot be undone."}
                  </span>
                  <SubmitButton pendingText="Removing…" className="text-red-600 hover:underline disabled:opacity-50">
                    Remove
                  </SubmitButton>
                </form>
              </td>
            </tr>
          ))}
          {students.length === 0 && (
            <tr>
              <td colSpan={4} className="py-4 text-center text-neutral-400">
                No students yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
