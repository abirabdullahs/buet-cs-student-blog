import { useState } from "react";
import jsonp from "jsonp";
import { Send } from "lucide-react";
import { cn } from "../lib/utils";
import { toast } from "sonner";

interface NewsletterFormProps {
  className?: string;
  buttonText?: string;
}

export default function NewsletterForm({ className, buttonText = "Subscribe" }: NewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus("loading");
    
    const url = import.meta.env.VITE_MAILCHIMP_URL;
    
    if (!url) {
      // Fallback for demo purposes if no URL is provided
      setTimeout(() => {
        setStatus("success");
        setMessage("🎉 You're subscribed! (Demo mode)");
        toast.success("Successfully subscribed to the newsletter!");
        setEmail("");
      }, 1500);
      return;
    }

    // Mailchimp URL needs to be modified for JSONP
    const jsonpUrl = url.replace("/post?", "/post-json?") + `&EMAIL=${encodeURIComponent(email)}`;

    jsonp(jsonpUrl, { param: "c" }, (err, data) => {
      if (err) {
        setStatus("error");
        setMessage("An error occurred. Please try again.");
        toast.error("Failed to subscribe. Please try again.");
      } else if (data.result !== "success") {
        setStatus("error");
        // Mailchimp sometimes returns HTML in the error message
        const errorMsg = data.msg.includes("<") ? "This email is already subscribed or invalid." : data.msg;
        setMessage(errorMsg);
        toast.error(errorMsg);
      } else {
        setStatus("success");
        setMessage("🎉 You're subscribed!");
        toast.success("Successfully subscribed to the newsletter!");
        setEmail("");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className={cn("w-full max-w-md", className)}>
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          required
          disabled={status === "loading" || status === "success"}
          className="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-70"
        />
        <button
          type="submit"
          disabled={status === "loading" || status === "success"}
          className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-70 disabled:hover:bg-indigo-600 shrink-0 shadow-sm hover:shadow-md hover:shadow-indigo-500/20 active:scale-95"
        >
          {status === "loading" ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : status === "success" ? (
            "Subscribed!"
          ) : (
            <>
              {buttonText}
              <Send className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
      
      {message && (
        <p className={cn(
          "mt-3 text-sm font-medium animate-in fade-in slide-in-from-top-1",
          status === "success" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
        )}>
          {message}
        </p>
      )}
    </form>
  );
}
