import { motion, useInView, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase";

function AnimatedNumber({ value }: { value: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-50px" });
  const spring = useSpring(0, { duration: 2000, bounce: 0 });
  const display = useTransform(spring, (current) => Math.round(current));

  useEffect(() => {
    if (isInView) {
      spring.set(value);
    }
  }, [isInView, spring, value]);

  return <motion.span ref={ref}>{display}</motion.span>;
}

export default function StatsBar() {
  const [stats, setStats] = useState([
    { label: "Total Posts", value: 0 },
    { label: "Categories", value: 0 },
    { label: "Subscribers", value: 1250 }, // Placeholder for now
  ]);

  useEffect(() => {
    const q = query(collection(db, "posts"), where("status", "==", "published"));
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const posts = querySnapshot.docs.map(doc => doc.data());
      const totalPosts = posts.length;
      const categories = new Set(posts.map(p => p.category).filter(Boolean));
      
      setStats([
        { label: "Total Posts", value: totalPosts },
        { label: "Categories", value: categories.size },
        { label: "Subscribers", value: 1250 },
      ]);
    });

    return () => unsubscribe();
  }, []);

  return (
    <section className="py-12 bg-white dark:bg-slate-900 border-y border-slate-100 dark:border-slate-800 relative z-10">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="flex flex-col items-center justify-center py-4 md:py-0"
            >
              <div className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-2 font-mono">
                <AnimatedNumber value={stat.value} />
                {stat.label === "Subscribers" && "+"}
              </div>
              <div className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {stat.label}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
