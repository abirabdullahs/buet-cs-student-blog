import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { TypeAnimation } from "react-type-animation";
import { ArrowDown } from "lucide-react";
import { Link } from "react-router-dom";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase";

interface HeroData {
  name: string;
  tagline: string;
  profileImageUrl: string;
}

export default function Hero() {
  const [heroData, setHeroData] = useState<HeroData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, "settings", "site"), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setHeroData({
          name: data.heroName || "Abir Abdullah",
          tagline: data.heroTagline || "Exploring the world of computer science, building cool projects, and sharing my journey one line of code at a time.",
          profileImageUrl: data.profileImageUrl || "https://drive.google.com/file/d/1tCjFlOrtfILXayc661BvW2nO9A1VDWP3/view?usp=drive_link"
        });
      } else {
        setHeroData({
          name: "Abir Abdullah",
          tagline: "Exploring the world of computer science, building cool projects, and sharing my journey one line of code at a time.",
          profileImageUrl: "https://drive.google.com/file/d/1tCjFlOrtfILXayc661BvW2nO9A1VDWP3/view?usp=drive_link"
        });
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching hero data:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading || !heroData) return null;

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Animated Gradient Background */}
      <div className="absolute inset-0 z-0 animate-gradient-xy bg-linear-to-br from-indigo-100 via-purple-50 to-white dark:from-slate-900 dark:via-indigo-950 dark:to-slate-900 transition-colors duration-700" />

      {/* Floating Particles */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-indigo-500/10 dark:bg-indigo-400/10 blur-3xl"
            initial={{
              x: Math.random() * 300,
              y: Math.random() * 300,
              scale: Math.random() * 0.5 + 0.5,
            }}
            animate={{
              x: [Math.random() * 500, Math.random() * 500],
              y: [Math.random() * 500, Math.random() * 500],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: Math.random() * 10 + 10,
              repeat: Infinity,
              repeatType: "reverse",
              ease: "easeInOut",
            }}
            style={{
              width: Math.random() * 300 + 100,
              height: Math.random() * 300 + 100,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 container mx-auto px-6 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-8"
        >
          <div className="relative w-32 h-32 md:w-40 md:h-40 rounded-full p-1 bg-linear-to-tr from-indigo-500 to-purple-500 shadow-xl">
            <img
              src={heroData.profileImageUrl}
              alt="Profile"
              className="w-full h-full object-cover rounded-full border-4 border-white dark:border-slate-900"
              referrerPolicy="no-referrer"
            />
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-4xl md:text-6xl font-bold text-slate-900 dark:text-white mb-4 tracking-tight"
        >
          Hi, I'm <span className="text-transparent bg-clip-text bg-linear-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">{heroData.name}</span>
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="text-xl md:text-2xl font-medium text-slate-600 dark:text-slate-300 mb-6 h-8"
        >
          <TypeAnimation
            sequence={[
              "CS Student at BUET",
              2000,
              "Full-Stack Developer",
              2000,
              "Tech Enthusiast & Writer",
              2000,
            ]}
            wrapper="span"
            speed={50}
            repeat={Infinity}
          />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="max-w-2xl text-slate-600 dark:text-slate-400 mb-10 text-lg"
        >
          {heroData.tagline}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="flex flex-col sm:flex-row gap-4"
        >
          <Link
            to="/blog"
            className="px-8 py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition-colors shadow-lg shadow-indigo-500/30"
          >
            Read My Blog
          </Link>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5, duration: 1 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center text-slate-400 dark:text-slate-500"
      >
        <span className="text-sm font-medium mb-2 uppercase tracking-widest">Scroll</span>
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}
        >
          <ArrowDown className="w-5 h-5" />
        </motion.div>
      </motion.div>
    </section>
  );
}
