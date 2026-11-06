import { eq } from "drizzle-orm";
import { db } from "./index";
import { users } from "./schema";
import { hashPassword } from "@/features/auth/password";

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env to seed the admin account");
  }

  const existingAdmin = await db.query.users.findFirst({
    where: eq(users.position, "admin"),
  });

  if (existingAdmin) {
    console.log(`Admin already exists (${existingAdmin.email}) — skipping, no changes made.`);
    return;
  }

  const existingByEmail = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (existingByEmail) {
    throw new Error(
      `A user with email ${email} already exists but is not an admin (position=${existingByEmail.position}). Refusing to overwrite — change ADMIN_EMAIL or resolve this manually.`
    );
  }

  const passwordHash = await hashPassword(password);

  const [admin] = await db
    .insert(users)
    .values({
      name: "Admin",
      lastName: "User",
      email,
      password: passwordHash,
      position: "admin",
    })
    .returning();

  console.log(`Admin account created: ${admin.email} (id ${admin.id})`);
}

seedAdmin()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
