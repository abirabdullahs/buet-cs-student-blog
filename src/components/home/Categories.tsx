import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Code, Terminal, BookOpen, Coffee, Cpu, Globe, Hash } from "lucide-react";
import { Link } from "react-router-dom";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase";

interface CategoryData {
  name: string;
  count: number;
  icon: any;
  color: string;
}

const CATEGORY_CONFIG: Record<string, { icon: any; color: string }> = {
  "web dev": { icon: Globe, color: "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" },
  "algorithms": { icon: Code, color: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400" },
  "buet life": { icon: BookOpen, color: "bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" },
  "linux": { icon: Terminal, color: "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400" },
  "hardware": { icon: Cpu, color: "bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400" },
  "rants": { icon: Coffee, color: "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300" },
};

export default function Categories() {
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "posts"), where("status", "==", "published"));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const counts: Record<string, number> = {};
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.category) {
          counts[data.category] = (counts[data.category] || 0) + 1;
        }
      });

      const catList = Object.entries(counts).map(([name, count]) => {
        const config = CATEGORY_CONFIG[name.toLowerCase()] || { 
          icon: Hash, 
          color: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400" 
        };
        return {
          name,
          count,
          ...config
        };
      });

      setCategories(catList.sort((a, b) => b.count - a.count));
      setLoading(false);
    }, (error) => {
      console.error("Error fetching categories:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <section className="py-20 bg-white dark:bg-slate-900">
        <div className="container mx-auto px-6">
          <div className="flex flex-wrap justify-center gap-4 max-w-4xl mx-auto">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 w-32 bg-slate-100 dark:bg-slate-800 rounded-full animate-pulse"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (categories.length === 0) return null;

  return (
    <section className="py-20 bg-white dark:bg-slate-900">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">Explore Topics</h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Dive into specific categories to find exactly what you're looking for, from coding tutorials to university experiences.
          </p>
        </motion.div>

        <div className="flex flex-wrap justify-center gap-4 md:gap-6 max-w-4xl mx-auto">
          {categories.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <motion.div
                key={cat.name}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
              >
                <Link
                  to={`/blog?category=${cat.name.toLowerCase()}`}
                  className="group flex items-center gap-3 px-5 py-3 rounded-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-indigo-500 transition-colors shadow-sm hover:shadow-md"
                >
                  <div className={`p-2 rounded-full ${cat.color} transition-transform group-hover:scale-110`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-medium text-slate-800 dark:text-slate-200">{cat.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {cat.count}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
