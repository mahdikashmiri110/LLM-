import { count } from "drizzle-orm";
import { db } from "@/db";
import { projects, submissions } from "@/db/schema";
import { listTeachers, listStudents } from "@/features/users";

async function getDashboardCounts() {
  const [teachers, students, [projectRow], [submissionRow]] = await Promise.all([
    listTeachers(),
    listStudents(),
    db.select({ value: count() }).from(projects),
    db.select({ value: count() }).from(submissions),
  ]);

  return {
    teacherCount: teachers.length,
    studentCount: students.length,
    projectCount: projectRow.value,
    submissionCount: submissionRow.value,
  };
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-neutral-200 bg-white px-4 py-3">
      <div className="text-sm text-neutral-500">{label}</div>
      <div className="text-2xl font-semibold text-neutral-900">{value}</div>
    </div>
  );
}

export default async function AdminDashboardPage() {
  const counts = await getDashboardCounts();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Teachers" value={counts.teacherCount} />
        <StatCard label="Students" value={counts.studentCount} />
        <StatCard label="Projects" value={counts.projectCount} />
        <StatCard label="Submissions" value={counts.submissionCount} />
      </div>
    </div>
  );
}
