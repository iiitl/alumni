import { featuredAlumni } from "@/lib/data";
import DirectoryClient from "@/app/directory/DirectoryClient";

export const metadata = { title: "Alumni Directory" };

export default function DirectoryPage() {
  // Repeat the seed list a couple of times so the layout looks populated
  const directory = [...featuredAlumni, ...featuredAlumni, ...featuredAlumni];

  return <DirectoryClient alumni={directory} />;
}
