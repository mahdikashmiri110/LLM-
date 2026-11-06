import { and, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { projects } from "@/db/schema";

export class ProjectNotFoundError extends Error {
  constructor() {
    super("Project not found.");
  }
}

export class NotProjectOwnerError extends Error {
  constructor() {
    super("You do not own this project.");
  }
}

export class DeadlineInPastError extends Error {
  constructor() {
    super("Deadline must be in the future.");
  }
}

const projectInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  requirements: z.string().trim().min(1, "Requirements are required"),
  links: z
    .string()
    .trim()
    .optional()
    .or(z.literal("")),
  deadline: z.coerce.date().refine((d) => d.getTime() > Date.now(), {
    message: "Deadline must be in the future",
  }),
  field: z
    .string()
    .trim()
    .optional()
    .or(z.literal("")),
});

export type ProjectInput = z.input<typeof projectInputSchema>;

async function getOwnedProject(teacherId: number, projectId: number) {
  const project = await db.query.projects.findFirst({ where: eq(projects.id, projectId) });
  if (!project) {
    throw new ProjectNotFoundError();
  }
  if (project.teacherId !== teacherId) {
    throw new NotProjectOwnerError();
  }
  return project;
}

export async function createProject(teacherId: number, input: ProjectInput) {
  const data = projectInputSchema.parse(input);

  const [project] = await db
    .insert(projects)
    .values({
      title: data.title,
      requirements: data.requirements,
      links: data.links || null,
      deadline: data.deadline,
      field: data.field || null,
      teacherId,
    })
    .returning();

  return project;
}

export async function updateProject(teacherId: number, projectId: number, input: ProjectInput) {
  await getOwnedProject(teacherId, projectId);
  const data = projectInputSchema.parse(input);

  const [updated] = await db
    .update(projects)
    .set({
      title: data.title,
      requirements: data.requirements,
      links: data.links || null,
      deadline: data.deadline,
      field: data.field || null,
    })
    .where(eq(projects.id, projectId))
    .returning();

  return updated;
}

export async function deleteProject(teacherId: number, projectId: number): Promise<void> {
  await getOwnedProject(teacherId, projectId);
  await db.delete(projects).where(eq(projects.id, projectId));
}

export async function publishProject(teacherId: number, projectId: number) {
  const project = await getOwnedProject(teacherId, projectId);

  if (project.deadline.getTime() <= Date.now()) {
    throw new DeadlineInPastError();
  }

  const [updated] = await db
    .update(projects)
    .set({ publishDate: new Date() })
    .where(eq(projects.id, projectId))
    .returning();

  return updated;
}

export async function listAllProjects() {
  return db.query.projects.findMany({
    orderBy: (p, { desc }) => [desc(p.createdAt)],
    with: { teacher: true },
  });
}

export async function listOwnProjects(teacherId: number) {
  return db.query.projects.findMany({
    where: eq(projects.teacherId, teacherId),
    orderBy: (p, { desc }) => [desc(p.createdAt)],
  });
}

export async function listPublishedProjects(opts?: { field?: string }) {
  const conditions = [isNotNull(projects.publishDate)];
  if (opts?.field) {
    conditions.push(eq(projects.field, opts.field));
  }

  return db.query.projects.findMany({
    where: and(...conditions),
    orderBy: (p, { asc }) => [asc(p.deadline)],
  });
}
