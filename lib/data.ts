export type EventItem = {
  slug: string;
  title: string;
  date: string;
  location: string;
  type: "Reunion" | "Webinar" | "Talk" | "Meetup";
  excerpt: string;
};

export type NewsItem = {
  slug: string;
  title: string;
  date: string;
  category: string;
  excerpt: string;
};

export type AlumnusItem = {
  name: string;
  batch: string;
  branch: string;
  role: string;
  company: string;
  city: string;
};

export const events: EventItem[] = [
  {
    slug: "annual-reunion-2026",
    title: "Annual Alumni Reunion 2026",
    date: "2026-12-19",
    location: "IIIT Lucknow Campus, Chak Ganjaria",
    type: "Reunion",
    excerpt:
      "Join us on campus for the flagship annual reunion — talks, tours, batch dinners, and the alumni awards night.",
  },
  {
    slug: "founders-fireside-bengaluru",
    title: "Founders Fireside — Bengaluru",
    date: "2026-05-24",
    location: "Bengaluru, India",
    type: "Meetup",
    excerpt:
      "An intimate evening with IIITL founders building across SaaS, fintech, and AI. Featuring lightning talks and Q&A.",
  },
  {
    slug: "webinar-research-careers",
    title: "Webinar: Pursuing a Research Career After IIITL",
    date: "2026-04-27",
    location: "Online",
    type: "Webinar",
    excerpt:
      "PhD students and postdocs from CMU, ETH Zurich, and IISc share how they navigated grad school applications.",
  },
  {
    slug: "sf-bay-area-spring-mixer-2026",
    title: "SF Bay Area Alumni Spring Mixer",
    date: "2026-05-16",
    location: "Mission District, San Francisco",
    type: "Meetup",
    excerpt:
      "Drinks, food, and open networking for alumni across South Bay and SF, hosted at a reserved patio courtyard.",
  },
  {
    slug: "systems-engineering-at-scale",
    title: "Systems Engineering at Scale: From IIITL to Tier-1 Infra",
    date: "2026-05-08",
    location: "Audi 2, IIIT Lucknow Campus & live-streamed",
    type: "Talk",
    excerpt:
      "A technical lecture for pre-final and final year undergrads, followed by an open engineering AMA.",
  },
  {
    slug: "delhi-ncr-spring-dinner-2026",
    title: "Delhi NCR Spring Dinner & Catchup",
    date: "2026-04-18",
    location: "Cyber Hub, Gurugram",
    type: "Meetup",
    excerpt:
      "An informal dinner for all alumni based in Noida, Gurugram, and Delhi, in a reserved dining room.",
  },
];

export const news: NewsItem[] = [
  {
    slug: "alumni-fund-launch",
    title: "Alumni-led ₹1 Cr fund launched for student innovation",
    date: "2026-03-30",
    category: "Announcement",
    excerpt:
      "The IIITL Alumni Innovation Fund will support student-led prototypes and early-stage ideas across batches.",
  },
  {
    slug: "founders-club",
    title: "Founders Club crosses 50 alumni-built startups",
    date: "2026-03-12",
    category: "Spotlight",
    excerpt:
      "From YC-backed AI startups to bootstrapped fintech, the IIITL Founders Club now spans every major hub.",
  },
  {
    slug: "global-meetup-week",
    title: "Global Meetup Week brings IIITL alumni together in 12 cities",
    date: "2026-02-22",
    category: "Community",
    excerpt:
      "A weeklong wave of alumni meetups across India, the US, the UK, and Singapore — organized entirely by volunteers.",
  },
  {
    slug: "neurips-icml-2026-papers",
    title: "Three IIITL graduates publish systems and AI papers at NeurIPS and ICML 2026",
    date: "2026-02-04",
    category: "Research",
    excerpt:
      "Research on multi-agent reinforcement learning, formal compiler verification, and geometric deep learning by alumni at ETH Zurich, DeepMind, and Carnegie Mellon.",
  },
  {
    slug: "campus-innovation-lab",
    title: "Campus update: New innovation lab and fabrication studio opens at Chak Ganjaria",
    date: "2026-01-18",
    category: "Announcement",
    excerpt:
      "The 4,000 sq ft research wing has FPGA testbenches, GPU workstations, and an open hardware bay funded by alumni and the institute.",
  },
  {
    slug: "founding-batch-story",
    title: "The Story of the Founding Batch: 2015–2019",
    date: "2025-10-15",
    category: "Retrospective",
    excerpt:
      "How IIIT Lucknow's first batch studied, built, and graduated while the institute was still finding its feet.",
  },
  {
    slug: "how-axios-grew",
    title: "How Axios Grew from a Dorm Project to Institute Society",
    date: "2025-08-20",
    category: "Essay",
    excerpt:
      "The story of Axios, from a handful of students in a hostel room to the technical society of IIIT Lucknow.",
  },
  {
    slug: "open-source-infrastructure-in-college",
    title: "Building Open-Source Infrastructure in College",
    date: "2025-05-12",
    category: "Op-Ed",
    excerpt:
      "Why student-run, open-source projects are worth the effort, and what it takes to keep them maintained.",
  },
  {
    slug: "first-decade-of-iiit-lucknow",
    title: "Reflections on the First Decade of IIIT Lucknow",
    date: "2024-12-18",
    category: "Chronicle",
    excerpt:
      "Alumni and faculty look back on ten years of IIIT Lucknow, from its first classrooms to the permanent campus.",
  },
];

export const featuredAlumni: AlumnusItem[] = [
  {
    name: "Aarav Mehta",
    batch: "2019",
    branch: "CSE",
    role: "Senior Software Engineer",
    company: "Google",
    city: "Bengaluru",
  },
  {
    name: "Ishita Verma",
    batch: "2018",
    branch: "IT",
    role: "Product Manager",
    company: "Atlassian",
    city: "Sydney",
  },
  {
    name: "Rohan Singh",
    batch: "2020",
    branch: "ECE",
    role: "PhD Researcher",
    company: "ETH Zurich",
    city: "Zurich",
  },
  {
    name: "Priya Nair",
    batch: "2017",
    branch: "CSE",
    role: "Co-founder & CTO",
    company: "Lumen AI",
    city: "San Francisco",
  },
];

export const jobs: {
  title: string;
  company: string;
  location: string;
  type: string;
  postedBy: string;
}[] = [
  {
    title: "Founding Engineer",
    company: "Lumen AI",
    location: "Remote",
    type: "Full-time",
    postedBy: "Priya Nair, '17",
  },
  {
    title: "Backend Engineer Intern",
    company: "Razorpay",
    location: "Bengaluru",
    type: "Internship",
    postedBy: "Aarav Mehta, '19",
  },
  {
    title: "ML Research Engineer",
    company: "Sarvam AI",
    location: "Bengaluru",
    type: "Full-time",
    postedBy: "Karan Gupta, '18",
  },
];
