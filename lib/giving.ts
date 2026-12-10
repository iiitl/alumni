import { connection } from "next/server";
import { connectDB } from "@/lib/db";
import GivingPage, { type IGivingPage } from "@/models/GivingPage";
import { ACCOUNT_FIELDS, type GivingAccount, type GivingContent } from "@/lib/giving-input";

/** The `_id` of the one document that holds the Give Back page. */
export const GIVING_PAGE_ID = "giving";

function toContent(doc: Pick<IGivingPage, "account" | "sections"> | null): GivingContent {
  const account: GivingAccount = {};
  for (const field of ACCOUNT_FIELDS) {
    const value = doc?.account?.[field];
    if (typeof value === "string" && value) account[field] = value;
  }
  const sections = (doc?.sections ?? []).map((s) => ({ title: s.title, body: s.body ?? "" }));
  return { account, sections };
}

async function load(): Promise<GivingContent> {
  await connectDB();
  const doc = await GivingPage.findById(GIVING_PAGE_ID).select("account sections").lean();
  return toContent(doc);
}

/**
 * The Give Back page as admins last saved it; empty until they save it.
 * Throws if the database can't be read, so the admin editor never starts from
 * a blank form that would overwrite the saved content.
 */
export async function readGivingContent(): Promise<GivingContent> {
  await connection();
  return load();
}

/** For the public page: shows the page without details if the database can't be read. */
export async function getGivingContent(): Promise<GivingContent> {
  // Outside the try: during a build it stops prerendering by throwing, and that must not be caught.
  await connection();
  try {
    return await load();
  } catch (error) {
    console.error({ severity: "ERROR", event: "GET_GIVING_PAGE_FAILED", error });
    return { account: {}, sections: [] };
  }
}
