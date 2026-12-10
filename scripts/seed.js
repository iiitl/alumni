import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

const SEED_EVENTS = [
  {
    slug: "annual-reunion-2026",
    title: "Annual Alumni Reunion 2026",
    date: "2026-12-19",
    time: "10:00 – 21:30 IST",
    location: "IIIT Lucknow Campus, Chak Ganjaria",
    city: "Lucknow",
    type: "Reunion",
    excerpt:
      "Join us on campus for the flagship annual reunion — talks, tours, batch dinners, and the alumni awards night.",
    host: "Axios & IIITL Alumni Network",
    status: "published",
  },
  {
    slug: "founders-fireside-bengaluru",
    title: "Founders Fireside — Bengaluru",
    date: "2026-05-24",
    time: "18:00 – 21:30 IST",
    location: "Indiranagar, Bengaluru",
    city: "Bengaluru",
    type: "Meetup",
    excerpt:
      "An intimate evening with IIITL founders building across SaaS, fintech, and AI. Featuring lightning talks and Q&A.",
    host: "Bengaluru Chapter",
    status: "published",
  },
  {
    slug: "webinar-research-careers",
    title: "Webinar: Pursuing a Research Career After IIITL",
    date: "2026-04-27",
    time: "19:30 – 21:00 IST",
    location: "Online",
    city: "Online",
    type: "Webinar",
    excerpt:
      "PhD students and postdocs from CMU, ETH Zurich, and IISc share how they navigated grad school applications.",
    host: "IIITL Research Guild",
    status: "published",
  },
];

const SEED_ALUMNI = [
  {
    linkedinSlug: "aditya-mahamuni",
    linkedinUrl: "https://www.linkedin.com/in/aditya-mahamuni/",
    name: "Aditya Mahamuni",
    headline: "Software & Systems Engineer · IIIT Lucknow",
    role: "Software Engineer",
    company: "CoreStack Systems",
    city: "Bengaluru",
    location: "Bengaluru, Karnataka, India",
    batch: 2024,
    degree: "B.Tech",
    program: "B.Tech Computer Science & Artificial Intelligence",
    branch: "CSAI",
    skills: ["TypeScript", "Distributed Systems", "Go"],
    photoUrl: "/alumni/aditya-mahamuni.jpg",
    education: [
      {
        school: "Indian Institute of Information Technology, Lucknow",
        degree: "B.Tech",
        fieldOfStudy: "Computer Science & AI",
        startYear: 2020,
        endYear: 2024,
        isIiitl: true,
      },
    ],
    iiitlEducationFound: true,
    verificationStatus: "approved",
    source: "seed",
  },
  {
    linkedinSlug: "digvijay555",
    linkedinUrl: "https://www.linkedin.com/in/digvijay555/",
    name: "Digvijay Deshmukh",
    headline: "Systems & Referral Lead · IIIT Lucknow",
    role: "Software Engineer",
    company: "Acme Systems",
    city: "Bengaluru",
    location: "Bengaluru, Karnataka, India",
    batch: 2023,
    degree: "B.Tech",
    program: "B.Tech Computer Science & Artificial Intelligence",
    branch: "CSAI",
    skills: ["TypeScript", "Next.js", "Systems"],
    photoUrl: "/alumni/digvijay-deshmukh.jpg",
    education: [
      {
        school: "Indian Institute of Information Technology, Lucknow",
        degree: "B.Tech",
        fieldOfStudy: "Computer Science & AI",
        startYear: 2019,
        endYear: 2023,
        isIiitl: true,
      },
    ],
    iiitlEducationFound: true,
    verificationStatus: "approved",
    source: "seed",
  },
  {
    linkedinSlug: "omswami2004",
    linkedinUrl: "https://www.linkedin.com/in/omswami2004/",
    name: "Om Swami",
    headline: "Backend & Infrastructure Engineer · IIIT Lucknow",
    role: "Backend Engineer",
    company: "CloudScale India",
    city: "Hyderabad",
    location: "Hyderabad, Telangana, India",
    batch: 2025,
    degree: "B.Tech",
    program: "B.Tech Information Technology",
    branch: "IT",
    skills: ["Go", "Node.js", "MongoDB"],
    photoUrl: "/alumni/om-swami.jpg",
    education: [
      {
        school: "Indian Institute of Information Technology, Lucknow",
        degree: "B.Tech",
        fieldOfStudy: "Information Technology",
        startYear: 2021,
        endYear: 2025,
        isIiitl: true,
      },
    ],
    iiitlEducationFound: true,
    verificationStatus: "approved",
    source: "seed",
  },
  {
    linkedinSlug: "soham-balwant-85406928a",
    linkedinUrl: "https://www.linkedin.com/in/soham-balwant-85406928a/",
    name: "Soham Balwant",
    headline: "ML & Full-Stack Engineer · IIIT Lucknow",
    role: "ML Engineer",
    company: "DataForge Labs",
    city: "Pune",
    location: "Pune, Maharashtra, India",
    batch: 2024,
    degree: "B.Tech",
    program: "B.Tech Computer Science and Engineering",
    branch: "CSE",
    skills: ["Python", "PyTorch", "React"],
    photoUrl: "/alumni/soham-balwant.jpg",
    education: [
      {
        school: "Indian Institute of Information Technology, Lucknow",
        degree: "B.Tech",
        fieldOfStudy: "Computer Science",
        startYear: 2020,
        endYear: 2024,
        isIiitl: true,
      },
    ],
    iiitlEducationFound: true,
    verificationStatus: "approved",
    source: "seed",
  },
  {
    linkedinSlug: "arsh-katkar-3100ba255",
    linkedinUrl: "https://www.linkedin.com/in/arsh-katkar-3100ba255/",
    name: "Arsh Katkar",
    headline: "Full-Stack Developer · IIIT Lucknow (Dummy Seed Profile)",
    role: "Full-Stack Developer",
    company: "Vertex Digital",
    city: "Mumbai",
    location: "Mumbai, Maharashtra, India",
    batch: 2024,
    degree: "B.Tech",
    program: "B.Tech Computer Science & Business",
    branch: "CSB",
    skills: ["TypeScript", "React", "PostgreSQL"],
    education: [
      {
        school: "Indian Institute of Information Technology, Lucknow",
        degree: "B.Tech",
        fieldOfStudy: "Computer Science & Business",
        startYear: 2020,
        endYear: 2024,
        isIiitl: true,
      },
    ],
    iiitlEducationFound: true,
    verificationStatus: "approved",
    source: "seed",
  },
  {
    linkedinSlug: "gauravkabra7",
    linkedinUrl: "https://www.linkedin.com/in/gauravkabra7/",
    name: "Gaurav Kabra",
    headline: "Software Engineer · IIIT Lucknow (Dummy Seed Profile)",
    role: "Software Engineer",
    company: "FinStack Labs",
    city: "Bengaluru",
    location: "Bengaluru, Karnataka, India",
    batch: 2022,
    degree: "B.Tech",
    program: "B.Tech Information Technology",
    branch: "IT",
    skills: ["Java", "Spring Boot", "AWS"],
    education: [
      {
        school: "Indian Institute of Information Technology, Lucknow",
        degree: "B.Tech",
        fieldOfStudy: "Information Technology",
        startYear: 2018,
        endYear: 2022,
        isIiitl: true,
      },
    ],
    iiitlEducationFound: true,
    verificationStatus: "approved",
    source: "seed",
  },
];

async function seed() {
  if (!MONGODB_URI) {
    console.error("MONGODB_URI is not set.");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    const db = mongoose.connection.db;

    await db.collection("pings").insertOne({
      message: "pong",
      createdAt: new Date(),
    });

    for (const ev of SEED_EVENTS) {
      await db.collection("events").updateOne(
        { slug: ev.slug },
        {
          $setOnInsert: {
            ...ev,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );
    }

    for (const al of SEED_ALUMNI) {
      await db.collection("alumni").updateOne(
        { linkedinSlug: al.linkedinSlug },
        {
          $setOnInsert: {
            ...al,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        },
        { upsert: true }
      );
    }

    const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
    if (ownerEmail) {
      const ownerDoc = await db.collection("users").findOne({ email: ownerEmail });
      if (ownerDoc) {
        await db.collection("users").updateOne(
          { _id: ownerDoc._id },
          { $set: { role: "owner", verificationStatus: "verified", onboardingCompleted: true } }
        );
      }

      const jobCount = await db.collection("jobs").countDocuments();
      if (jobCount === 0 && ownerDoc) {
        await db.collection("jobs").insertMany([
          {
            title: "Founding Engineer",
            company: "Lumen AI",
            location: "Bengaluru / Remote",
            workMode: "Remote",
            type: "Founding Team",
            level: "founding",
            compensation: "Competitive + Equity",
            skills: ["TypeScript", "Rust", "Systems"],
            directReferral: true,
            postedBy: ownerDoc._id,
            postedByLabel: ownerDoc.name || ownerEmail,
            status: "open",
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          {
            title: "Backend Engineer Intern",
            company: "Razorpay",
            location: "Bengaluru",
            workMode: "Hybrid",
            type: "Internship",
            level: "intern",
            compensation: "Stipend",
            skills: ["Go", "Kubernetes", "PostgreSQL"],
            directReferral: true,
            postedBy: ownerDoc._id,
            postedByLabel: ownerDoc.name || ownerEmail,
            status: "open",
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]);
      }
    }

    console.log("Seed successful");
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error);
    process.exit(1);
  }
}

seed();
