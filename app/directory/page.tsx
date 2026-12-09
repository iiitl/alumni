import DirectoryClient from "@/app/directory/DirectoryClient";
import { getDirectoryAlumni } from "@/lib/alumni";

export const metadata = { title: "Alumni Directory" };

export default async function DirectoryPage() {
  const alumni = await getDirectoryAlumni();

  return <DirectoryClient alumni={alumni} />;
}
