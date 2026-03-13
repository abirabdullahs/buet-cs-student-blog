import Hero from "../components/home/Hero";
import StatsBar from "../components/home/StatsBar";
import FeaturedPosts from "../components/home/FeaturedPosts";
import Categories from "../components/home/Categories";
import RecentPosts from "../components/home/RecentPosts";
import Newsletter from "../components/home/Newsletter";
import AboutSnippet from "../components/home/AboutSnippet";

export default function Home() {
  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      <Hero />
      <StatsBar />
      <FeaturedPosts />
      <Categories />
      <RecentPosts />
      <Newsletter />
      <AboutSnippet />
    </main>
  );
}
