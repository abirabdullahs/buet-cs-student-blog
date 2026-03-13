import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase";

interface AboutData {
  title: string;
  description: string;
  imageUrl: string;
  skills: string[];
}

export default function AboutSnippet() {
  const [aboutData, setAboutData] = useState<AboutData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, "settings", "site"), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setAboutData({
          title: data.aboutTitle || "Who am I?",
          description: data.aboutText || "I'm an undergraduate Computer Science student at BUET with a passion for building scalable web applications and exploring new technologies.",
          imageUrl: data.aboutImageUrl || "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=800&auto=format&fit=crop",
          skills: data.skills || ["React", "TypeScript", "Node.js", "Firebase", "Tailwind CSS", "C++", "Python", "UI/UX Design"]
        });
      } else {
        // Fallback defaults
        setAboutData({
          title: "Who am I?",
          description: "I'm an undergraduate Computer Science student at BUET with a passion for building scalable web applications and exploring new technologies. When I'm not studying for exams or debugging code, I write about my experiences and learnings here.",
          imageUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=800&auto=format&fit=crop",
          skills: ["React", "TypeScript", "Node.js", "Firebase", "Tailwind CSS", "C++", "Python", "UI/UX Design"]
        });
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching about data:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading || !aboutData) return null;

  return (
    <section className="py-20 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800">
      <div className="container mx-auto px-6 max-w-5xl">
        <div className="flex flex-col md:flex-row items-center gap-12">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="w-full md:w-1/2"
          >
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-3xl transform rotate-3 scale-105 opacity-20 dark:opacity-40"></div>
              <img
                src={aboutData.imageUrl}
                alt="Working on laptop"
                className="relative rounded-3xl shadow-xl w-full object-cover aspect-[4/3]"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="w-full md:w-1/2"
          >
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">{aboutData.title}</h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6 text-lg">
              {aboutData.description}
            </p>
            
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white uppercase tracking-wider mb-3">Core Skills & Interests</h3>
              <div className="flex flex-wrap gap-2">
                {aboutData.skills.map((skill, idx) => (
                  <motion.span
                    key={skill}
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.05 }}
                    className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    {skill}
                  </motion.span>
                ))}
              </div>
            </div>

            <Link
              to="/blog"
              className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-medium hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
            >
              Read My Blog
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
