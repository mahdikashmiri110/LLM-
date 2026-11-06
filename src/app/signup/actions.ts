"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { createUser, EmailAlreadyExistsError } from "@/features/users";
import { rateLimit } from "@/lib/rate-limit";

// Self-registration is for STUDENTS only. The role is fixed here, never read
// from the form, so nobody can sign themselves up as a teacher or admin.
// Teachers are still created by the admin; the admin only by the seed script.
const SIGNUPS_PER_IP_PER_HOUR = 10;

export async function signupAction(formData: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(`signup:${ip}`, SIGNUPS_PER_IP_PER_HOUR, 60 * 60 * 1000).allowed) {
    redirect(`/signup?error=${encodeURIComponent("Too many sign-ups from this network. Please try again later.")}`);
  }

  const password = String(formData.get("password") ?? "");
  if (password !== String(formData.get("confirmPassword") ?? "")) {
    redirect(`/signup?error=${encodeURIComponent("The passwords don't match.")}`);
  }

  try {
    await createUser({
      name: String(formData.get("name") ?? ""),
      lastName: String(formData.get("lastName") ?? ""),
      email: String(formData.get("email") ?? ""),
      password,
      position: "student",
    });
  } catch (e) {
    if (e instanceof EmailAlreadyExistsError) {
      redirect(`/signup?error=${encodeURIComponent("An account with this email already exists. Sign in instead.")}`);
    }
    if (e instanceof ZodError) {
      redirect(`/signup?error=${encodeURIComponent(e.issues[0]?.message ?? "Invalid input")}`);
    }
    throw e;
  }

  // Sign-up and sign-in are separate steps: the new student now logs in.
  redirect("/login?success=registered");
}
