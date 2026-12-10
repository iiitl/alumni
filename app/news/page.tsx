import { getAllNews } from "@/lib/news";
import NewsClient from "@/app/news/NewsClient";

export const metadata = { title: "News" };

export default async function NewsPage() {
  const news = await getAllNews();
  return <NewsClient news={news} />;
}
