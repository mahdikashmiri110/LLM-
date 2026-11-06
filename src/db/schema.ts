import {
  pgEnum,
  pgTable,
  serial,
  integer,
  text,
  boolean,
  numeric,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const positionEnum = pgEnum("position", ["student", "admin", "teacher"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  position: positionEnum("position").notNull().default("student"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  requirements: text("requirements"),
  links: text("links"),
  date: timestamp("date").defaultNow().notNull(),
  deadline: timestamp("deadline").notNull(),
  teacherId: integer("teacher_id").references(() => users.id, { onDelete: "cascade" }),
  publishDate: timestamp("publish_date"),
  field: text("field"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const submissions = pgTable("submissions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  projectId: integer("project_id").references(() => projects.id, { onDelete: "cascade" }),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
  file: text("file"),
  score: numeric("score"),
  date: timestamp("date").defaultNow().notNull(),
  feedback: text("feedback"),
  aiFeedback: text("ai_feedback"),
  fieldOfStudy: text("field_of_study"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
  // One submission per student per project, enforced by the DB too — the
  // app-level check in assertCanSubmit alone can't stop two concurrent submits.
  uniqueIndex("submissions_project_user_unique").on(t.projectId, t.userId),
]);

// Single global row: admin-configurable AI model + site-wide enable toggle.
// Runtime-mutable from the admin UI (Step 16), which is exactly why this is a
// DB row and not an env var — an env var can't be changed without a redeploy.
export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  aiEnabled: boolean("ai_enabled").notNull().default(false),
  aiModel: text("ai_model"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const aiUsages = pgTable("ai_usages", {
  id: serial("id").primaryKey(),
  submissionId: integer("submission_id").references(() => submissions.id, { onDelete: "cascade" }),
  aiModel: text("ai_model"),
  usageDetail: text("usage_detail"),
  used: boolean("used").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  submissions: many(submissions),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  teacher: one(users, { fields: [projects.teacherId], references: [users.id] }),
  submissions: many(submissions),
}));

export const submissionsRelations = relations(submissions, ({ one, many }) => ({
  project: one(projects, { fields: [submissions.projectId], references: [projects.id] }),
  user: one(users, { fields: [submissions.userId], references: [users.id] }),
  aiUsages: many(aiUsages),
}));

export const aiUsagesRelations = relations(aiUsages, ({ one }) => ({
  submission: one(submissions, { fields: [aiUsages.submissionId], references: [submissions.id] }),
}));
