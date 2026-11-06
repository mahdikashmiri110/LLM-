"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { requireRole } from "@/features/auth/guard";
import { createUser, removeUser, EmailAlreadyExistsError, CannotModifyAdminError } from "@/features/users";
import { updateAiSettings } from "@/features/ai";

async function createUserAction(formData: FormData, position: "teacher" | "student") {
  await requireRole("admin");

  const redirectTo = position === "teacher" ? "/admin/teachers" : "/admin/students";

  const name = String(formData.get("name") ?? "");
  const lastName = String(formData.get("lastName") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  try {
    await createUser({ name, lastName, email, password, position });
  } catch (e) {
    if (e instanceof EmailAlreadyExistsError) {
      redirect(`${redirectTo}?error=email-exists`);
    }
    if (e instanceof ZodError) {
      redirect(`${redirectTo}?error=${encodeURIComponent(e.issues[0]?.message ?? "Invalid input")}`);
    }
    throw e;
  }

  revalidatePath(redirectTo);
  redirect(`${redirectTo}?success=created`);
}

export async function createTeacherAction(formData: FormData) {
  await createUserAction(formData, "teacher");
}

export async function createStudentAction(formData: FormData) {
  await createUserAction(formData, "student");
}

export async function removeUserAction(formData: FormData) {
  await requireRole("admin");

  const id = Number(formData.get("id"));
  // Comes from the form, so only allow admin pages — never another site
  // ("//evil.com" is a protocol-relative URL, hence the explicit check).
  const requested = String(formData.get("redirectTo") ?? "");
  const redirectTo =
    requested === "/admin" || (requested.startsWith("/admin/") && !requested.includes("//")) ? requested : "/admin";

  try {
    await removeUser(id);
  } catch (e) {
    if (e instanceof CannotModifyAdminError) {
      redirect(`${redirectTo}?error=cannot-remove-admin`);
    }
    throw e;
  }

  revalidatePath(redirectTo);
  redirect(`${redirectTo}?success=removed`);
}

export async function updateAiSettingsAction(formData: FormData) {
  await requireRole("admin");

  const aiEnabled = formData.get("aiEnabled") === "on";
  const aiModel = String(formData.get("aiModel") ?? "");

  try {
    await updateAiSettings({ aiEnabled, aiModel });
  } catch (e) {
    if (e instanceof ZodError) {
      redirect(`/admin/ai-settings?error=${encodeURIComponent(e.issues[0]?.message ?? "Invalid input")}`);
    }
    throw e;
  }

  revalidatePath("/admin/ai-settings");
  redirect("/admin/ai-settings?success=saved");
}
