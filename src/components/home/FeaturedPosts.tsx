import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Clock, Calendar } from "lucide-react";
import { Link } from "react-router-dom";
import { collection, query, where, onSnapshot, limit, Timestamp } from "firebase/firestore";
import { db } from "../../firebase";
import { Post } from "../../pages/Blog";

export default function FeaturedPosts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, "posts"),
      where("status", "==", "published"),
      where("isFeatured", "==", true),
      limit(3)
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedPosts: Post[] = [];
      querySnapshot.forEach((doc) => {
        fetchedPosts.push({ id: doc.id, ...doc.data() } as Post);
      });
      setPosts(fetchedPosts);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching featured posts:", error);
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
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white dark:bg-slate-900 rounded-2xl h-[400px] border border-slate-100 dark:border-slate-800"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (posts.length === 0) return null;

  return (
    <section className="py-20 bg-slate-50 dark:bg-slate-950">
      <div className="container mx-auto px-6">
        <div className="flex justify-between items-end mb-12">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-2">Featured Posts</h2>
            <p className="text-slate-600 dark:text-slate-400">Handpicked articles you might enjoy.</p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="hidden md:block"
          >
            <Link to="/blog" className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
              View All Posts &rarr;
            </Link>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {posts.map((post, idx) => (
            <motion.article
              key={post.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="group bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 border border-slate-100 dark:border-slate-800 flex flex-col"
            >
              <Link to={`/blog/${post.slug || post.id}`} className="block relative aspect-[16/10] overflow-hidden">
                <img
                  src={post.coverImageUrl || "https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?q=80&w=800&auto=format&fit=crop"}
                  alt={post.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />
                {post.category && (
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 rounded-full">
                      {post.category}
                    </span>
                  </div>
                )}
              </Link>
              <div className="p-6 flex flex-col flex-grow">
                <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mb-3">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(post.publishedAt)}</span>
                  {post.readTime && (
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {post.readTime} min read</span>
                  )}
                </div>
                <Link to={`/blog/${post.slug || post.id}`} className="block group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3 line-clamp-2">{post.title}</h3>
                </Link>
                <p className="text-slate-600 dark:text-slate-400 text-sm line-clamp-3 mb-4 flex-grow">
                  {post.excerpt || post.content.substring(0, 150) + "..."}
                </p>
                <Link to={`/blog/${post.slug || post.id}`} className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline mt-auto">
                  Read Article &rarr;
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
        
        <div className="mt-10 text-center md:hidden">
          <Link to="/blog" className="inline-block px-6 py-3 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-medium">
            View All Posts
          </Link>
        </div>
      </div>
    </section>
  );
}
