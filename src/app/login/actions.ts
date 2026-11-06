"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword } from "@/features/auth/password";
import { createSessionToken, setSessionCookie, clearSessionCookie } from "@/features/auth/session";

const loginInputSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function loginAction(formData: FormData) {
  const parsed = loginInputSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    redirect(`/login?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Invalid input")}`);
  }

  const { email, password } = parsed.data;

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });

  if (!user) {
    redirect("/login?error=invalid-credentials");
  }

  const valid = await verifyPassword(password, user.password);
  if (!valid) {
    redirect("/login?error=invalid-credentials");
  }

  const token = await createSessionToken({ userId: user.id, position: user.position });
  await setSessionCookie(token);

  redirect(`/${user.position}`);
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}
