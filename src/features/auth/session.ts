import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { positionEnum } from "@/db/schema";

export type Position = (typeof positionEnum.enumValues)[number];

export type SessionPayload = {
  userId: number;
  position: Position;
};

export const SESSION_COOKIE_NAME = "lms_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not set");
  }
  return new TextEncoder().encode(secret);
}

function isPosition(value: unknown): value is Position {
  return (
    typeof value === "string" &&
    (positionEnum.enumValues as readonly string[]).includes(value)
  );
}

// Edge-safe: only uses `jose`, no `next/headers`. This is what middleware (Step 5)
// calls directly after reading the cookie off the raw request.
export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId === "number" && isPosition(payload.position)) {
      return { userId: payload.userId, position: payload.position };
    }
    return null;
  } catch {
    return null;
  }
}

// Server Component / Server Action / Route Handler only (uses next/headers).
export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
