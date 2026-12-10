import { connection } from "next/server";
import { cached } from "@/lib/cache";
import { connectDB } from "@/lib/db";
import Alumnus from "@/models/Alumnus";
import User from "@/models/User";

/** What the directory returns; contact/LinkedIn fields are gated to signed-in members and respect privacy. */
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
  contactEmail?: string | null;
  rollNumber?: string | null;
  userId?: string | null;
  openToMentorship?: boolean;
};

const PUBLIC_FIELDS =
  "name headline role company city batch degree program branch skills linkedinUrl photoUrl";

/**
 * Only approved or alumnus-claimed profiles are shown publicly. The scraper approves a
 * profile itself when it has an IIITL education entry; an admin approves the rest.
 */
const LISTED = {
  verificationStatus: { $in: ["approved", "claimed"] },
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

type LinkedUserFields = {
  _id: unknown;
  alumnusId?: unknown;
  email?: string;
  rollNumber?: string;
  privacy?: {
    showEmailToMembers?: boolean;
    showRollNumber?: boolean;
    showLinkedIn?: boolean;
    showCompany?: boolean;
    showCity?: boolean;
    openToMentorship?: boolean;
  };
};

const LINKEDIN_URL = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\//i;

function safePhotoUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("https://")) return url;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  return null;
}

function toPublic(
  doc: AlumnusFields,
  isAuthenticated: boolean,
  linkedUser?: LinkedUserFields
): PublicAlumnus {
  const privacy = linkedUser?.privacy;
  const allowCompany = privacy?.showCompany ?? true;
  const allowCity = privacy?.showCity ?? true;
  const allowLinkedIn = isAuthenticated && (privacy?.showLinkedIn ?? true);

  return {
    id: String(doc._id),
    name: doc.name,
    headline: doc.headline || null,
    role: doc.role || null,
    company: allowCompany ? doc.company || null : null,
    city: allowCity ? doc.city || null : null,
    batch: typeof doc.batch === "number" ? doc.batch : null,
    degree: doc.degree || null,
    program: doc.program || null,
    branch: doc.branch || null,
    skills: doc.skills ?? [],
    // Decision 1: basic card is public; contact & LinkedIn details require sign-in.
    linkedinUrl:
      allowLinkedIn && doc.linkedinUrl && LINKEDIN_URL.test(doc.linkedinUrl)
        ? doc.linkedinUrl
        : null,
    photoUrl: safePhotoUrl(doc.photoUrl),
    ...(isAuthenticated && linkedUser
      ? {
          userId: String(linkedUser._id),
          openToMentorship: Boolean(privacy?.openToMentorship),
          contactEmail: privacy?.showEmailToMembers ? linkedUser.email ?? null : null,
          rollNumber: privacy?.showRollNumber ? linkedUser.rollNumber ?? null : null,
        }
      : {}),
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

/**
 * The member accounts linked to these records, by record id, for a signed-in
 * viewer. Never cached: a change to someone's privacy settings applies at
 * once, and their email address isn't copied into Redis.
 */
async function linkedUsers(docs: AlumnusFields[]): Promise<Map<string, LinkedUserFields>> {
  if (docs.length === 0) return new Map();
  await connectDB();
  const users = await User.find({ alumnusId: { $in: docs.map((doc) => doc._id) } })
    .select("alumnusId email rollNumber privacy")
    .lean<LinkedUserFields[]>();
  return new Map(
    users.filter((user) => user.alumnusId).map((user) => [String(user.alumnusId), user])
  );
}

/** Everyone listed in the directory, newest batch first. */
export async function getDirectoryAlumni(options?: {
  isAuthenticated?: boolean;
}): Promise<PublicAlumnus[]> {
  await connection();
  const isAuthenticated = Boolean(options?.isAuthenticated);
  const docs = await listedRecords();
  const users = isAuthenticated ? await linkedUsers(docs) : new Map<string, LinkedUserFields>();
  // toPublic runs on the way out of the cache too, so its checks on links
  // apply to whatever the cache held.
  return docs.map((doc) => toPublic(doc, isAuthenticated, users.get(String(doc._id))));
}

export type DirectoryQueryParams = {
  q?: string;
  degree?: string;
  batch?: number;
  branch?: string;
  city?: string;
  sort?: "batch_desc" | "batch_asc" | "name_asc";
  page?: number;
  limit?: number;
  isAuthenticated?: boolean;
};

/**
 * Server-side filtered and paginated directory query for API and SSR consumers.
 * Not cached: it is keyed by what the visitor typed, so every distinct search
 * would be a new cache entry.
 */
export async function queryDirectoryAlumni(params: DirectoryQueryParams) {
  await connection();
  await connectDB();

  const isAuthenticated = Boolean(params.isAuthenticated);
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(48, Math.max(1, params.limit ?? 12));

  const filter: Record<string, unknown> = { ...LISTED };
  if (params.degree) filter.degree = params.degree;
  if (typeof params.batch === "number" && !isNaN(params.batch)) filter.batch = params.batch;
  if (params.branch) filter.branch = params.branch;
  if (params.city) filter.city = params.city;
  if (params.q && params.q.trim()) {
    const escaped = params.q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { name: regex },
      { company: regex },
      { role: regex },
      { city: regex },
      { branch: regex },
      { headline: regex },
      { skills: regex },
    ];
  }

  const sortOrder: Record<string, 1 | -1> =
    params.sort === "name_asc"
      ? { name: 1 }
      : params.sort === "batch_asc"
        ? { batch: 1, name: 1 }
        : { batch: -1, name: 1 };

  const [total, docs] = await Promise.all([
    Alumnus.countDocuments(filter),
    Alumnus.find(filter)
      .select(PUBLIC_FIELDS)
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<AlumnusFields[]>(),
  ]);

  const userByAlumnusId = isAuthenticated
    ? await linkedUsers(docs)
    : new Map<string, LinkedUserFields>();

  return {
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items: docs.map((doc) =>
      toPublic(doc, isAuthenticated, userByAlumnusId.get(String(doc._id)))
    ),
  };
}

const filled = (value: unknown) => typeof value === "string" && value !== "";

/** Up to `count` different items, picked at random, copying the list only once. */
function pickRandom<T>(items: T[], count: number): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    const index = Math.floor(Math.random() * pool.length);
    picked.push(pool[index]);
    pool[index] = pool[pool.length - 1];
    pool.pop();
  }
  return picked;
}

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
    // Those with a photo first; the rest only to make up the number.
    const hasPhoto = (doc: AlumnusFields) => safePhotoUrl(doc.photoUrl) !== null;
    const picked = pickRandom(candidates.filter(hasPhoto), count);
    if (picked.length < count) {
      picked.push(
        ...pickRandom(
          candidates.filter((doc) => !hasPhoto(doc)),
          count - picked.length
        )
      );
    }
    return picked.map((doc) => toPublic(doc, false));
  } catch (error) {
    console.error({ severity: "ERROR", event: "SPOTLIGHT_ALUMNI_FAILED", error });
    return [];
  }
}
