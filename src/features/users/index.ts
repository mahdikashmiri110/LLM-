import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword } from "@/features/auth/password";
import type { Position } from "@/features/auth/session";

type CreatableRole = Exclude<Position, "admin">;

export class EmailAlreadyExistsError extends Error {
  constructor(email: string) {
    super(`A user with email ${email} already exists.`);
  }
}

export class CannotModifyAdminError extends Error {
  constructor() {
    super("The admin account cannot be created or removed through user management.");
  }
}

const createUserSchema = z.object({
  name: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  position: z.enum(["teacher", "student"]),
});

export type CreateUserInput = z.input<typeof createUserSchema>;

export async function createUser(input: {
  name: string;
  lastName: string;
  email: string;
  password: string;
  position: CreatableRole;
}) {
  if (input.position !== "teacher" && input.position !== "student") {
    throw new CannotModifyAdminError();
  }

  const data = createUserSchema.parse(input);

  const existing = await db.query.users.findFirst({ where: eq(users.email, data.email) });
  if (existing) {
    throw new EmailAlreadyExistsError(data.email);
  }

  const passwordHash = await hashPassword(data.password);

  const [user] = await db
    .insert(users)
    .values({
      name: data.name,
      lastName: data.lastName,
      email: data.email,
      password: passwordHash,
      position: data.position,
    })
    .returning();

  return user;
}

export async function listTeachers() {
  const teachers = await db.query.users.findMany({
    where: eq(users.position, "teacher"),
    with: { projects: true },
    orderBy: (u, { asc }) => [asc(u.createdAt)],
  });

  return teachers.map((t) => ({
    id: t.id,
    name: t.name,
    lastName: t.lastName,
    email: t.email,
    createdAt: t.createdAt,
    projectCount: t.projects.length,
  }));
}

export async function listStudents() {
  const students = await db.query.users.findMany({
    where: eq(users.position, "student"),
    with: { submissions: true },
    orderBy: (u, { asc }) => [asc(u.createdAt)],
  });

  return students.map((s) => ({
    id: s.id,
    name: s.name,
    lastName: s.lastName,
    email: s.email,
    createdAt: s.createdAt,
    submissionCount: s.submissions.length,
  }));
}

export async function removeUser(id: number): Promise<void> {
  const target = await db.query.users.findFirst({ where: eq(users.id, id) });
  if (!target) {
    return;
  }
  if (target.position === "admin") {
    throw new CannotModifyAdminError();
  }

  await db.delete(users).where(eq(users.id, id));
}
