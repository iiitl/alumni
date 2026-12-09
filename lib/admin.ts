import { auth } from "@/auth";
import { isIiitlEmail, normalizeEmail } from "@/lib/auth-utils";

/** A signed-in member who is on the admin list. */
export type Admin = { id: string; email: string };

/**
 * The admin list: the comma-separated addresses in the `ADMIN_EMAILS`
 * environment variable. Empty when it isn't set, so nobody is an admin until
 * someone is named there.
 */
function adminEmails(): Set<string> {
  return new Set(
    (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((entry) => normalizeEmail(entry))
      .filter(isIiitlEmail)
  );
}

/**
 * The signed-in admin, or `null` for everyone else. Admin pages, actions and
 * API routes must each call this themselves: it reads the session cookie,
 * which a visitor can't forge, where a request header can be set to anything.
 */
export async function getAdmin(): Promise<Admin | null> {
  const session = await auth();
  const id = session?.user?.id;
  const email = normalizeEmail(session?.user?.email);
  if (typeof id !== "string" || !id || !isIiitlEmail(email)) return null;
  return adminEmails().has(email) ? { id, email } : null;
}
