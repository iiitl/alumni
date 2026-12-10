import NextAuth, { CredentialsSignin } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { getMongoClient } from "@/lib/mongodb";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { limit } from "@/lib/ratelimit";
import { IIITL_EMAIL_DOMAIN, isIiitlEmail, normalizeEmail } from "@/lib/auth-utils";
import { clientIpKey } from "@/lib/client-ip";
import bcrypt from "bcryptjs";
import { savePendingGoogleSignup } from "@/lib/pending-google-signup";
import { isOwnerEmail, resolveEffectiveRole, type MemberRole, type SystemRole } from "@/lib/rbac";

/** The `code` Auth.js reports when a password sign-in is refused for too many attempts. */
export const RATE_LIMITED_CODE = "rate_limited";

class RateLimitedSignin extends CredentialsSignin {
  code = RATE_LIMITED_CODE;
}

/**
 * Longer than any password the site accepts. Anything bigger is refused
 * before it is hashed.
 */
const MAX_SIGNIN_PASSWORD_LENGTH = 1024;

/**
 * A bcrypt hash that no password matches. Sign-ins for unknown addresses are
 * compared against it, so they take as long as a wrong password for a member
 * and the response time doesn't show who has an account.
 */
const NO_ACCOUNT_HASH = "$2b$10$A245x9qhol4P3ZuqA0z6iuhMdobSHAbzzQHH7lkSDG40N.N/fz0pS";

/**
 * Logs a rejected sign-in so abuse can be monitored without telling the user why.
 */
function logRejectedSignIn(reason: string, details: Record<string, unknown>) {
  console.warn({ severity: "WARNING", event: "AUTH_SIGNIN_REJECTED", reason, ...details });
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: MongoDBAdapter(getMongoClient),
  session: {
    // The Credentials provider only ever issues JWT session cookies, so the
    // whole app uses JWT sessions. The adapter still stores users and their
    // linked Google accounts.
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          // Only a hint for Google's account picker; enforced in the signIn callback.
          hd: IIITL_EMAIL_DOMAIN,
        },
      },
    }),
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const email = normalizeEmail(credentials?.email);
        const password = credentials?.password;
        if (!email || typeof password !== "string" || !password || password.length > MAX_SIGNIN_PASSWORD_LENGTH) {
          return null;
        }

        // Limit password guessing. Lives here rather than in the server action
        // so direct POSTs to /api/auth/callback/credentials are covered too.
        const ip = clientIpKey(request.headers);

        // 1. Per IP: one address trying many accounts.
        const ipLimit = await limit(`login_ip_${ip}`, { maxRequests: 20, window: "15m" });
        if (!ipLimit.success) {
          logRejectedSignIn("credentials_rate_limited", { email, ip });
          throw new RateLimitedSignin();
        }

        // 2. Per IP and account: one address guessing at one member.
        const ipAccountLimit = await limit(`login_${ip}_${email}`, { maxRequests: 5, window: "15m" });
        if (!ipAccountLimit.success) {
          logRejectedSignIn("credentials_rate_limited", { email, ip });
          throw new RateLimitedSignin();
        }

        // 3. Per account, whatever the IP.
        const accountLimit = await limit(`login_account_${email}`, { maxRequests: 50, window: "1h" });
        if (!accountLimit.success) {
          logRejectedSignIn("credentials_account_rate_limited", { email, ip });
          throw new RateLimitedSignin();
        }

        const db = (await getMongoClient()).db();
        const user = await db.collection("users").findOne({
          $or: [{ email }, { additionalEmails: { $elemMatch: { email, verified: true } } }],
        });
        const hashedPassword = typeof user?.hashedPassword === "string" ? user.hashedPassword : null;

        const isValid = await bcrypt.compare(password, hashedPassword ?? NO_ACCOUNT_HASH);

        if (!user || !hashedPassword) {
          logRejectedSignIn("credentials_unknown_user", { email });
          return null;
        }
        // Only @iiitl.ac.in users or alumni explicitly linked via admin invite can sign in.
        const primaryEmail = normalizeEmail(user.email);
        const isAllowedEmail =
          isIiitlEmail(primaryEmail) || Boolean(user.alumnusId && user.verificationStatus === "verified");
        if (!isAllowedEmail) {
          logRejectedSignIn("wrong_domain", { email });
          return null;
        }
        if (!isValid) {
          logRejectedSignIn("credentials_bad_password", { email });
          return null;
        }

        const effectiveRole = resolveEffectiveRole(primaryEmail ?? email, user.role as string | undefined);
        const memberRole =
          user.memberRole === "student" || user.memberRole === "alumni" || user.memberRole === "faculty"
            ? (user.memberRole as MemberRole)
            : null;

        return {
          id: user._id.toString(),
          email: primaryEmail ?? email,
          name: typeof user.name === "string" ? user.name : null,
          role: effectiveRole,
          memberRole,
          onboardingCompleted: Boolean(user.onboardingCompleted),
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        const hd = profile?.hd || profile?.domain;
        if (hd !== IIITL_EMAIL_DOMAIN || profile?.email_verified !== true) {
          logRejectedSignIn("google_wrong_domain_or_unverified", { hd, email: profile?.email });
          return false;
        }
      }

      const email = normalizeEmail(user.email || profile?.email);

      if (account?.provider === "google") {
        if (!isIiitlEmail(email)) {
          logRejectedSignIn("wrong_domain", { email, provider: account.provider });
          return false;
        }

        const db = (await getMongoClient()).db();
        const existingUser = await db.collection("users").findOne({ email });

        if (!existingUser) {
          // New member: keep the Google profile until they set a password.
          try {
            const signupToken = await savePendingGoogleSignup({
              email,
              googleAccountId: account.providerAccountId,
              name: typeof profile?.name === "string" ? profile.name : undefined,
              image: typeof profile?.picture === "string" ? profile.picture : undefined,
            });
            return `/setup-password?token=${signupToken}`;
          } catch (error) {
            console.error({ severity: "ERROR", event: "GOOGLE_SIGNUP_PENDING_FAILED", email, error });
            return "/login?error=SignupUnavailable";
          }
        }

        const linkedGoogleAccount = await db.collection("accounts").findOne({
          userId: existingUser._id,
          provider: "google",
        });

        if (!linkedGoogleAccount) {
          logRejectedSignIn("google_not_linked", { email });
          return "/login?error=OAuthAccountNotLinked";
        }
      }

      if (account?.provider === "credentials") {
        if (!email) return false;
        // Credentials authorize() already checks domain / invited alumnus allowance.
        return true;
      }

      if (!isIiitlEmail(email)) {
        logRejectedSignIn("wrong_domain", { email, provider: account?.provider });
        return false;
      }

      return true;
    },
    jwt({ token, user }) {
      if (user) {
        const u = user as {
          role?: SystemRole;
          memberRole?: MemberRole | null;
          onboardingCompleted?: boolean;
          email?: string | null;
        };
        token.role = u.role ?? (isOwnerEmail(u.email) ? "owner" : "user");
        token.memberRole = u.memberRole ?? null;
        token.onboardingCompleted = Boolean(u.onboardingCompleted);
      }
      return token;
    },
    // Expose the member's id and role hints on the session.
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.role = (token.role as SystemRole | undefined) ?? "user";
      session.user.memberRole = (token.memberRole as MemberRole | null | undefined) ?? null;
      session.user.onboardingCompleted = Boolean(token.onboardingCompleted);
      return session;
    },
  },
});
