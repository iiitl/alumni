import { connection } from "next/server";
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

/** Everyone listed in the directory, newest batch first. Read on every request. */
export async function getDirectoryAlumni(): Promise<PublicAlumnus[]> {
  await connection();
  await connectDB();
  const docs = await Alumnus.find(LISTED)
    .select(PUBLIC_FIELDS)
    .sort({ batch: -1, name: 1 })
    .lean<AlumnusFields[]>();
  return docs.map(toPublic);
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
    const docs = await Alumnus.aggregate<AlumnusFields>([
      {
        $match: {
          ...LISTED,
          role: { $type: "string", $ne: "" },
          company: { $type: "string", $ne: "" },
        },
      },
      { $sample: { size: count } },
      {
        $project: Object.fromEntries(
          PUBLIC_FIELDS.split(" ").map((field) => [field, 1])
        ),
      },
    ]);
    return docs.map(toPublic);
  } catch (error) {
    console.error({ severity: "ERROR", event: "SPOTLIGHT_ALUMNI_FAILED", error });
    return [];
  }
}
