import { connection } from "next/server";
import { cached } from "@/lib/cache";
import { connectDB } from "@/lib/db";
import Alumnus from "@/models/Alumnus";

/** What the public pages show of an alumnus: no contact details, no full history. */
export type PublicAlumnus = {
  id: string;
  name: string;
  headline: string | null;
  role: string | null;
  company: string | null;
  city: string | null;
  batch: number | null;
  degree: string | null;
  program: string | null;
  branch: string | null;
  skills: string[];
  linkedinUrl: string | null;
  photoUrl: string | null;
};

const PUBLIC_FIELDS =
  "name headline role company city batch degree program branch skills linkedinUrl photoUrl";

// Every record comes from someone who agreed to be listed (the scraper skips
// the others); an admin can still hide one by rejecting it.
const LISTED = {
  verificationStatus: { $ne: "rejected" },
  name: { $type: "string", $ne: "" },
};

type AlumnusFields = {
  _id: unknown;
  name: string;
  headline?: string | null;
  role?: string | null;
  company?: string | null;
  city?: string | null;
  batch?: number | null;
  degree?: string | null;
  program?: string | null;
  branch?: string | null;
  skills?: string[] | null;
  linkedinUrl?: string | null;
  photoUrl?: string | null;
};

const LINKEDIN_URL = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\//i;

function toPublic(doc: AlumnusFields): PublicAlumnus {
  return {
    id: String(doc._id),
    name: doc.name,
    headline: doc.headline || null,
    role: doc.role || null,
    company: doc.company || null,
    city: doc.city || null,
    batch: typeof doc.batch === "number" ? doc.batch : null,
    degree: doc.degree || null,
    program: doc.program || null,
    branch: doc.branch || null,
    skills: doc.skills ?? [],
    linkedinUrl:
      doc.linkedinUrl && LINKEDIN_URL.test(doc.linkedinUrl)
        ? doc.linkedinUrl
        : null,
    photoUrl: doc.photoUrl?.startsWith("https://") ? doc.photoUrl : null,
  };
}

/**
 * The directory is public and read on every visit to the home page and the
 * directory, so it is cached: without that, anyone could make the database
 * scan the whole collection thousands of times a minute. The price is that a
 * change (a new record, or one an admin rejected) shows up to
 * `sharedSeconds + localSeconds` later, about 3 minutes.
 */
const DIRECTORY_CACHE = { localSeconds: 30, sharedSeconds: 150 };

/** The listed records as stored, newest batch first. Cached; see above. */
function listedRecords(): Promise<AlumnusFields[]> {
  return cached("directory:v1", DIRECTORY_CACHE, async () => {
    await connectDB();
    const docs = await Alumnus.find(LISTED)
      .select(PUBLIC_FIELDS)
      .sort({ batch: -1, name: 1 })
      .lean<AlumnusFields[]>();
    // Plain data only: the cache stores JSON.
    return docs.map((doc) => ({ ...doc, _id: String(doc._id) }));
  });
}

/** Everyone listed in the directory, newest batch first. */
export async function getDirectoryAlumni(): Promise<PublicAlumnus[]> {
  await connection();
  // toPublic runs on the way out of the cache too, so its checks on links
  // apply to whatever the cache held.
  return (await listedRecords()).map(toPublic);
}

const filled = (value: unknown) => typeof value === "string" && value !== "";

/**
 * A few listed alumni with a current role, picked at random on each request,
 * for the home page. Returns none if the directory can't be read, so the rest
 * of the page still renders.
 */
export async function getSpotlightAlumni(count = 4): Promise<PublicAlumnus[]> {
  await connection();
  try {
    const candidates = (await listedRecords()).filter(
      (doc) => filled(doc.role) && filled(doc.company)
    );
    // A partial shuffle: pick `count` different records without copying more than once.
    const pool = [...candidates];
    const picked: AlumnusFields[] = [];
    while (picked.length < count && pool.length > 0) {
      const index = Math.floor(Math.random() * pool.length);
      picked.push(pool[index]);
      pool[index] = pool[pool.length - 1];
      pool.pop();
    }
    return picked.map(toPublic);
  } catch (error) {
    console.error({ severity: "ERROR", event: "SPOTLIGHT_ALUMNI_FAILED", error });
    return [];
  }
}
