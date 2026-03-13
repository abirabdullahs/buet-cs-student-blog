import { motion } from "motion/react";
import { Mail } from "lucide-react";
import NewsletterForm from "../NewsletterForm";

export default function Newsletter() {
  return (
    <section className="py-24 bg-white dark:bg-slate-900 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-full pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-gradient-to-r from-indigo-500/20 to-purple-500/20 dark:from-indigo-500/10 dark:to-purple-500/10 blur-[100px] rounded-full" />
      </div>

      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto bg-gradient-to-br from-indigo-600 to-purple-700 rounded-3xl p-8 md:p-12 text-center shadow-2xl shadow-indigo-500/20"
        >
          <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm">
            <Mail className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Stay in the loop</h2>
          <p className="text-indigo-100 text-lg mb-8 max-w-xl mx-auto">
            Get my latest articles, project updates, and tech insights delivered straight to your inbox. No spam, ever.
          </p>

          <div className="flex justify-center">
            <NewsletterForm className="max-w-md w-full" buttonText="Subscribe" />
          </div>
          
          <p className="text-indigo-200 text-sm mt-6">
            Join <span className="font-bold text-white">1,250+</span> other subscribers.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
