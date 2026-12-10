import { connection } from "next/server";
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

/** Everyone listed in the directory, newest batch first. Read on every request. */
export async function getDirectoryAlumni(options?: {
  isAuthenticated?: boolean;
}): Promise<PublicAlumnus[]> {
  await connection();
  await connectDB();
  const isAuthenticated = Boolean(options?.isAuthenticated);

  const docs = await Alumnus.find(LISTED)
    .select(PUBLIC_FIELDS)
    .sort({ batch: -1, name: 1 })
    .lean<AlumnusFields[]>();

  let userByAlumnusId = new Map<string, LinkedUserFields>();
  if (isAuthenticated && docs.length > 0) {
    const ids = docs.map((d) => d._id);
    const linkedUsers = await User.find({ alumnusId: { $in: ids } })
      .select("alumnusId email rollNumber privacy")
      .lean<LinkedUserFields[]>();
    userByAlumnusId = new Map(
      linkedUsers
        .filter((u) => u.alumnusId)
        .map((u) => [String(u.alumnusId), u])
    );
  }

  return docs.map((doc) =>
    toPublic(doc, isAuthenticated, userByAlumnusId.get(String(doc._id)))
  );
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

/** Server-side filtered and paginated directory query for API and SSR consumers. */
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

  let userByAlumnusId = new Map<string, LinkedUserFields>();
  if (isAuthenticated && docs.length > 0) {
    const linkedUsers = await User.find({ alumnusId: { $in: docs.map((d) => d._id) } })
      .select("alumnusId email rollNumber privacy")
      .lean<LinkedUserFields[]>();
    userByAlumnusId = new Map(
      linkedUsers
        .filter((u) => u.alumnusId)
        .map((u) => [String(u.alumnusId), u])
    );
  }

  return {
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    items: docs.map((doc) =>
      toPublic(doc, isAuthenticated, userByAlumnusId.get(String(doc._id)))
    ),
  };
}

/**
 * A few listed alumni with a current role, picked at random on each request,
 * for the home page. Returns none if the database can't be reached, so the
 * rest of the page still renders.
 */
export async function getSpotlightAlumni(count = 4): Promise<PublicAlumnus[]> {
  await connection();
  try {
    await connectDB();
    const projection = Object.fromEntries(
      PUBLIC_FIELDS.split(" ").map((field) => [field, 1])
    );
    const baseMatch = {
      ...LISTED,
      role: { $type: "string", $ne: "" },
      company: { $type: "string", $ne: "" },
    };

    const withPhotos = await Alumnus.aggregate<AlumnusFields>([
      { $match: { ...baseMatch, photoUrl: { $type: "string", $ne: "" } } },
      { $sample: { size: count } },
      { $project: projection },
    ]);

    if (withPhotos.length >= count) {
      return withPhotos.map((doc) => toPublic(doc, false));
    }

    const pickedIds = withPhotos.map((doc) => doc._id);
    const remaining = await Alumnus.aggregate<AlumnusFields>([
      { $match: { ...baseMatch, _id: { $nin: pickedIds } } },
      { $sample: { size: count - withPhotos.length } },
      { $project: projection },
    ]);

    return [...withPhotos, ...remaining].map((doc) => toPublic(doc, false));
  } catch (error) {
    console.error({ severity: "ERROR", event: "SPOTLIGHT_ALUMNI_FAILED", error });
    return [];
  }
}
