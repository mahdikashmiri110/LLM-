import { getSession, type Position, type SessionPayload } from "./session";

export class UnauthenticatedError extends Error {
  constructor() {
    super("Not authenticated");
  }
}

export class ForbiddenError extends Error {
  constructor(allowed: Position[]) {
    super(`Requires role: ${allowed.join(", ")}`);
  }
}

// Usable from Server Components, Server Actions, and Route Handlers today.
// Middleware (Step 5) can't call this directly (it has no next/headers cookie
// jar for a NextRequest) — it reads the cookie itself and calls
// verifySessionToken from ./session, then applies the same role check inline.
export async function requireRole(allowed: Position | Position[]): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new UnauthenticatedError();
  }

  const allowedList = Array.isArray(allowed) ? allowed : [allowed];
  if (!allowedList.includes(session.position)) {
    throw new ForbiddenError(allowedList);
  }

  return session;
}
