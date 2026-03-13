import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Clock, ArrowRight, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { collection, query, where, onSnapshot, orderBy, limit, Timestamp } from "firebase/firestore";
import { db } from "../../firebase";
import { Post } from "../../pages/Blog";

export default function RecentPosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, "posts"),
      where("status", "==", "published"),
      orderBy("publishedAt", "desc"),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedPosts: Post[] = [];
      querySnapshot.forEach((doc) => {
        fetchedPosts.push({ id: doc.id, ...doc.data() } as Post);
      });
      setPosts(fetchedPosts);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching recent posts:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const formatDate = (timestamp?: Timestamp) => {
    if (!timestamp) return "Unknown date";
    return timestamp.toDate().toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  if (loading) {
    return (
      <section className="py-20 bg-slate-50 dark:bg-slate-950">
        <div className="container mx-auto px-6 max-w-4xl">
          <div className="flex flex-col gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white dark:bg-slate-900 rounded-2xl h-40 border border-slate-100 dark:border-slate-800"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (posts.length === 0) return null;

  return (
    <section className="py-20 bg-slate-50 dark:bg-slate-950">
      <div className="container mx-auto px-6 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Recent Posts</h2>
          <div className="w-20 h-1 bg-indigo-600 rounded-full"></div>
        </motion.div>

        <div className="flex flex-col gap-6">
          {posts.map((post, idx) => (
            <motion.article
              key={post.id}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
              className="group flex flex-col sm:flex-row gap-6 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 hover:shadow-md transition-shadow"
            >
              <Link to={`/blog/${post.slug || post.id}`} className="sm:w-1/3 shrink-0 overflow-hidden rounded-xl aspect-video sm:aspect-[4/3]">
                <img
                  src={post.coverImageUrl || "https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=400&auto=format&fit=crop"}
                  alt={post.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
              </Link>
              <div className="flex flex-col justify-center sm:w-2/3">
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(post.publishedAt)}</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></span>
                  {post.readTime && (
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {post.readTime} min read</span>
                  )}
                </div>
                <Link to={`/blog/${post.slug || post.id}`} className="group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 line-clamp-2">{post.title}</h3>
                </Link>
                <p className="text-slate-600 dark:text-slate-400 text-sm line-clamp-2 mb-4">
                  {post.excerpt || post.content.substring(0, 100) + "..."}
                </p>
                <Link to={`/blog/${post.slug || post.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline mt-auto w-fit">
                  Read more <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.article>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Link to="/blog" className="inline-block px-8 py-3 rounded-full border-2 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium hover:border-indigo-600 hover:text-indigo-600 dark:hover:border-indigo-400 dark:hover:text-indigo-400 transition-colors">
            View All Posts
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
