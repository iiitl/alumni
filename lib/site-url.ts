/**
 * The address the site is served at, for links in emails.
 *
 * `AUTH_URL` when it is set. On Vercel it may be left out: Auth.js works
 * without it there, so it often is, and then the project's production domain
 * is used, which Vercel provides. Never taken from the request, whose Host
 * header the sender chooses.
 *
 * @returns The site's origin, or null when it isn't configured.
 */
export function siteUrl(): string | null {
  const configured = process.env.AUTH_URL?.trim();
  if (configured) return configured;

  const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelDomain) return `https://${vercelDomain}`;

  return null;
}
