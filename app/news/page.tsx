import { news } from "@/lib/data";
import NewsClient from "@/app/news/NewsClient";

export const metadata = { title: "News" };

export default function NewsPage() {
  return <NewsClient news={news} />;
}
