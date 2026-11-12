import { Suspense } from "react";
import { listStudents } from "@/features/users";
import { SubmitButton } from "@/components/submit-button";
import { createStudentAction, removeUserAction } from "../actions";

// Personalized page: it reads the session and the database on every request, so it
// is allowed to block instead of being validated for instant navigation (see layout).
export const instant = false;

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
      <p role="alert" className="alert alert-error">
        {ERROR_MESSAGES[error] ?? error}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="alert alert-success">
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
      <h1 className="h1">Students</h1>

      <Suspense fallback={null}>
        <Banner searchParams={searchParams} />
      </Suspense>

      <form
        action={createStudentAction}
        className="panel flex flex-wrap items-end gap-2"
      >
        <input name="name" placeholder="First name" required className="input input-sm" />
        <input name="lastName" placeholder="Last name" required className="input input-sm" />
        <input name="email" type="email" placeholder="Email" required className="input input-sm" />
        <input name="password" type="password" placeholder="Password" required minLength={8} className="input input-sm" />
        <SubmitButton
          pendingText="Adding…"
          className="btn btn-primary btn-sm"
        >
          Add student
        </SubmitButton>
      </form>

      <div className="panel overflow-x-auto p-0">
      <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Submissions</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.name} {s.lastName}
                </td>
                <td>{s.email}</td>
                <td>{s.submissionCount}</td>
                <td className="text-right">
                  <form action={removeUserAction} className="inline-flex items-center gap-2">
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="redirectTo" value="/admin/students" />
                    <span className="text-xs text-muted">
                      {s.submissionCount > 0 ? "Deletes their submissions too — cannot be undone." : "Cannot be undone."}
                    </span>
                    <SubmitButton pendingText="Removing…" className="link text-clay hover:text-clay disabled:opacity-50">
                      Remove
                    </SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
            {students.length === 0 && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-muted">
                  No students yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
