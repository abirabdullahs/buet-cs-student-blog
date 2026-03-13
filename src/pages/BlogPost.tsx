import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, useScroll, useSpring } from "motion/react";
import { collection, query, where, getDocs, doc, updateDoc, increment, Timestamp, addDoc, onSnapshot, orderBy } from "firebase/firestore";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, signOut } from "firebase/auth";
import { db, auth } from "../firebase";
import { Post } from "./Blog";
import { Calendar, Clock, Eye, Share2, Bookmark, Facebook, Twitter, Linkedin, Link as LinkIcon, MessageSquare, User, Mail, Lock, UserPlus } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { cn } from "../lib/utils";

// Types
interface Comment {
  id: string;
  postId: string;
  authorName: string;
  authorPhoto?: string;
  authorUid: string;
  content: string;
  createdAt: Timestamp;
}

export default function BlogPost() {
  const { id: slug } = useParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [activeHeading, setActiveHeading] = useState<string>("");
  
  // Comments state
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [user, setUser] = useState(auth.currentUser);

  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authError, setAuthError] = useState("");
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  // Reading progress
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // Fetch post and related data
  useEffect(() => {
    const fetchPost = async () => {
      if (!slug) return;
      setLoading(true);
      
      try {
        // Try to find by slug first
        let q = query(collection(db, "posts"), where("slug", "==", slug), where("status", "==", "published"));
        let querySnapshot = await getDocs(q);
        
        // If not found by slug, try by ID
        if (querySnapshot.empty) {
          q = query(collection(db, "posts"), where("__name__", "==", slug), where("status", "==", "published"));
          querySnapshot = await getDocs(q);
        }

        if (!querySnapshot.empty) {
          const postDoc = querySnapshot.docs[0];
          const postData = { id: postDoc.id, ...postDoc.data() } as Post;
          setPost(postData);

          // Increment view count
          try {
            await updateDoc(doc(db, "posts", postDoc.id), {
              viewCount: increment(1)
            });
          } catch (e) {
            console.error("Failed to increment view count", e);
          }

          // Fetch related posts
          if (postData.category) {
            const relatedQ = query(
              collection(db, "posts"),
              where("category", "==", postData.category),
              where("status", "==", "published")
            );
            const relatedSnapshot = await getDocs(relatedQ);
            const related: Post[] = [];
            relatedSnapshot.forEach(d => {
              if (d.id !== postDoc.id) {
                related.push({ id: d.id, ...d.data() } as Post);
              }
            });
            setRelatedPosts(related.slice(0, 3));
          }

          // Check bookmark status
          const bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
          setIsBookmarked(bookmarks.includes(postDoc.id));
        }
      } catch (error) {
        console.error("Error fetching post:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPost();
  }, [slug]);

  // Fetch comments
  useEffect(() => {
    if (!post?.id) return;
    
    const q = query(
      collection(db, "comments"),
      where("postId", "==", post.id)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedComments: Comment[] = [];
      snapshot.forEach(doc => {
        fetchedComments.push({ id: doc.id, ...doc.data() } as Comment);
      });
      // Sort client-side since we didn't add a composite index
      fetchedComments.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
      setComments(fetchedComments);
    });

    return () => unsubscribe();
  }, [post?.id]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Extract ToC
  const toc = useMemo(() => {
    if (!post?.content) return [];
    const headingRegex = /^(#{2,3})\s+(.+)$/gm;
    const headings = [];
    let match;
    while ((match = headingRegex.exec(post.content)) !== null) {
      const level = match[1].length;
      const text = match[2];
      const id = text.toLowerCase().replace(/[^\w]+/g, '-');
      headings.push({ level, text, id });
    }
    return headings;
  }, [post?.content]);

  // Intersection Observer for ToC
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveHeading(entry.target.id);
          }
        });
      },
      { rootMargin: "0px 0px -80% 0px" }
    );

    toc.forEach((heading) => {
      const element = document.getElementById(heading.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [toc, post]);

  const toggleBookmark = () => {
    if (!post) return;
    const bookmarks = JSON.parse(localStorage.getItem("bookmarks") || "[]");
    if (isBookmarked) {
      const newBookmarks = bookmarks.filter((id: string) => id !== post.id);
      localStorage.setItem("bookmarks", JSON.stringify(newBookmarks));
      setIsBookmarked(false);
    } else {
      bookmarks.push(post.id);
      localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
      setIsBookmarked(true);
    }
  };

  const handleShare = (platform: string) => {
    const url = window.location.href;
    const title = post?.title || "Check out this post";
    
    switch (platform) {
      case "twitter":
        window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`, "_blank");
        break;
      case "facebook":
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, "_blank");
        break;
      case "linkedin":
        window.open(`https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}`, "_blank");
        break;
      case "copy":
        navigator.clipboard.writeText(url);
        // Could add a toast here
        break;
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setIsAuthLoading(true);
    try {
      if (authMode === "login") {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        await updateProfile(userCredential.user, {
          displayName: authName
        });
        // Force refresh user to get displayName
        setUser({ ...userCredential.user, displayName: authName } as any);
      }
      // Reset form
      setAuthEmail("");
      setAuthPassword("");
      setAuthName("");
    } catch (error: any) {
      console.error("Auth failed", error);
      setAuthError(error.message || "Authentication failed");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !post || !newComment.trim()) return;

    try {
      await addDoc(collection(db, "comments"), {
        postId: post.id,
        authorName: user.displayName || "Anonymous",
        authorPhoto: user.photoURL || "",
        authorUid: user.uid,
        content: newComment.trim(),
        createdAt: Timestamp.now()
      });
      setNewComment("");
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-32 pb-20 flex items-center justify-center bg-white dark:bg-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen pt-32 pb-20 flex items-center justify-center bg-white dark:bg-slate-950">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">Post Not Found</h1>
          <p className="text-slate-600 dark:text-slate-400 mb-8">The article you're looking for doesn't exist or has been removed.</p>
          <Link to="/blog" className="px-6 py-3 bg-indigo-600 text-white rounded-full font-medium hover:bg-indigo-700 transition-colors">
            Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  const formatDate = (timestamp?: Timestamp) => {
    if (!timestamp) return "Unknown date";
    return timestamp.toDate().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  return (
    <div className="bg-white dark:bg-slate-950 min-h-screen pb-20">
      {/* Reading Progress Bar */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-1 bg-indigo-600 origin-left z-50"
        style={{ scaleX }}
      />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 overflow-hidden">
        {post.coverImageUrl && (
          <div className="absolute inset-0 z-0">
            <img 
              src={post.coverImageUrl} 
              alt={post.title} 
              className="w-full h-full object-cover opacity-20 dark:opacity-10"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-white/50 via-white to-white dark:from-slate-950/50 dark:via-slate-950 dark:to-slate-950"></div>
          </div>
        )}
        
        <div className="container mx-auto px-6 relative z-10 max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-center gap-4 mb-6"
          >
            {post.category && (
              <span className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 text-sm font-semibold uppercase tracking-wider rounded-full">
                {post.category}
              </span>
            )}
            {post.readTime && (
              <span className="flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-400">
                <Clock className="w-4 h-4" /> {post.readTime} min read
              </span>
            )}
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white mb-8 leading-tight tracking-tight"
          >
            {post.title}
          </motion.h1>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="flex items-center justify-center gap-4 text-slate-600 dark:text-slate-400"
          >
            <div className="flex items-center gap-2">
              <img 
                src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=100&auto=format&fit=crop" 
                alt="Abir Abdullah" 
                className="w-10 h-10 rounded-full border-2 border-white dark:border-slate-800 shadow-sm"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              <div className="text-left">
                <p className="text-sm font-bold text-slate-900 dark:text-white">Abir Abdullah</p>
                <p className="text-xs flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(post.publishedAt)}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="container mx-auto px-6 max-w-7xl">
        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* Left Sidebar (Meta & Share) */}
          <div className="hidden lg:block w-16 shrink-0">
            <div className="sticky top-32 flex flex-col gap-4 items-center">
              <div className="flex flex-col items-center gap-1 text-slate-500 dark:text-slate-400 mb-4">
                <Eye className="w-5 h-5" />
                <span className="text-xs font-medium">{post.viewCount || 0}</span>
              </div>
              
              <div className="w-full h-px bg-slate-200 dark:bg-slate-800 mb-2"></div>
              
              <button onClick={toggleBookmark} className={cn("p-3 rounded-full transition-colors", isBookmarked ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400" : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700")}>
                <Bookmark className={cn("w-5 h-5", isBookmarked && "fill-current")} />
              </button>
              
              <button onClick={() => handleShare("twitter")} className="p-3 rounded-full bg-slate-100 text-slate-500 hover:bg-[#1DA1F2] hover:text-white dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-[#1DA1F2] dark:hover:text-white transition-colors">
                <Twitter className="w-5 h-5" />
              </button>
              
              <button onClick={() => handleShare("facebook")} className="p-3 rounded-full bg-slate-100 text-slate-500 hover:bg-[#4267B2] hover:text-white dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-[#4267B2] dark:hover:text-white transition-colors">
                <Facebook className="w-5 h-5" />
              </button>
              
              <button onClick={() => handleShare("linkedin")} className="p-3 rounded-full bg-slate-100 text-slate-500 hover:bg-[#0077b5] hover:text-white dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-[#0077b5] dark:hover:text-white transition-colors">
                <Linkedin className="w-5 h-5" />
              </button>
              
              <button onClick={() => handleShare("copy")} className="p-3 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 transition-colors">
                <LinkIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile Meta Bar */}
          <div className="lg:hidden flex items-center justify-between py-4 border-y border-slate-200 dark:border-slate-800 mb-8">
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
              <Eye className="w-4 h-4" />
              <span className="text-sm font-medium">{post.viewCount || 0} views</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={toggleBookmark} className={cn("p-2 rounded-full transition-colors", isBookmarked ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400" : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400")}>
                <Bookmark className={cn("w-4 h-4", isBookmarked && "fill-current")} />
              </button>
              <button onClick={() => handleShare("twitter")} className="p-2 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"><Twitter className="w-4 h-4" /></button>
              <button onClick={() => handleShare("copy")} className="p-2 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"><LinkIcon className="w-4 h-4" /></button>
            </div>
          </div>

          {/* Article Content */}
          <article className="flex-grow max-w-3xl w-full">
            <div className="prose prose-lg prose-slate dark:prose-invert max-w-none prose-headings:scroll-mt-24 prose-a:text-indigo-600 dark:prose-a:text-indigo-400 prose-img:rounded-2xl prose-img:shadow-md">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeSlug]}
                components={{
                  code({ node, inline, className, children, ...props }: any) {
                    const match = /language-(\w+)/.exec(className || "");
                    return !inline && match ? (
                      <div className="rounded-xl overflow-hidden my-6 shadow-lg">
                        <div className="bg-slate-800 px-4 py-2 text-xs text-slate-400 font-mono border-b border-slate-700 flex justify-between items-center">
                          <span>{match[1]}</span>
                        </div>
                        <SyntaxHighlighter
                          style={vscDarkPlus as any}
                          language={match[1]}
                          PreTag="div"
                          customStyle={{ margin: 0, padding: '1.5rem', background: '#0f172a' }}
                          {...props}
                        >
                          {String(children).replace(/\n$/, "")}
                        </SyntaxHighlighter>
                      </div>
                    ) : (
                      <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md text-indigo-600 dark:text-indigo-400 font-mono text-sm" {...props}>
                        {children}
                      </code>
                    );
                  },
                  img({ src, alt }) {
                    return <img src={src} alt={alt} referrerPolicy="no-referrer" loading="lazy" />;
                  }
                }}
              >
                {post.content}
              </ReactMarkdown>
            </div>

            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap gap-2">
                  {post.tags.map(tag => (
                    <Link key={tag} to={`/blog?tag=${tag}`} className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-full text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Author Box */}
            <div className="mt-12 p-8 bg-slate-50 dark:bg-slate-900/50 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-6 items-center sm:items-start text-center sm:text-left">
              <img 
                src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop" 
                alt="Abir Abdullah" 
                className="w-24 h-24 rounded-full object-cover shadow-md shrink-0"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Written by Abir Abdullah</h3>
                <p className="text-slate-600 dark:text-slate-400 mb-4">
                  CS Student at BUET, passionate about web development, algorithms, and sharing knowledge. I write about things I learn and build.
                </p>
                <Link to="/about" className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
                  More about me &rarr;
                </Link>
              </div>
            </div>

            {/* Comments Section */}
            <div className="mt-16 pt-12 border-t border-slate-200 dark:border-slate-800">
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-8 flex items-center gap-2">
                <MessageSquare className="w-6 h-6" />
                Comments ({comments.length})
              </h3>

              {/* Comment Form */}
              <div className="mb-10">
                {user ? (
                  <form onSubmit={handleCommentSubmit} className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 mb-2">
                      {user.photoURL ? (
                        <img src={user.photoURL} alt={user.displayName || "User"} className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" loading="lazy" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center"><User className="w-4 h-4 text-slate-500" /></div>
                      )}
                      <span className="font-medium text-slate-900 dark:text-white">{user.displayName}</span>
                      <button type="button" onClick={() => signOut(auth)} className="text-xs text-slate-500 hover:underline ml-auto">Sign out</button>
                    </div>
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Share your thoughts..."
                      className="w-full p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-900 dark:text-white resize-none min-h-[120px]"
                      required
                    />
                    <button 
                      type="submit" 
                      disabled={!newComment.trim()}
                      className="self-end px-6 py-2 bg-indigo-600 text-white rounded-full font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Post Comment
                    </button>
                  </form>
                ) : (
                  <div className="p-8 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
                    <div className="text-center mb-8">
                      <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                        {authMode === "login" ? "Welcome Back" : "Create an Account"}
                      </h4>
                      <p className="text-slate-600 dark:text-slate-400">
                        {authMode === "login" ? "Sign in to join the conversation" : "Sign up to start sharing your thoughts"}
                      </p>
                    </div>

                    <form onSubmit={handleAuth} className="max-w-sm mx-auto space-y-4">
                      {authMode === "signup" && (
                        <div>
                          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                          <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                              type="text"
                              value={authName}
                              onChange={(e) => setAuthName(e.target.value)}
                              className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                              placeholder="John Doe"
                              required
                            />
                          </div>
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input
                            type="email"
                            value={authEmail}
                            onChange={(e) => setAuthEmail(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            placeholder="you@example.com"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input
                            type="password"
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                            placeholder="••••••••"
                            required
                          />
                        </div>
                      </div>

                      {authError && (
                        <p className="text-sm text-red-600 dark:text-red-400 text-center">{authError}</p>
                      )}

                      <button
                        type="submit"
                        disabled={isAuthLoading}
                        className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isAuthLoading ? "Processing..." : (authMode === "login" ? "Sign In" : "Sign Up")}
                      </button>

                      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
                        {authMode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
                        <button
                          type="button"
                          onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
                          className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                        >
                          {authMode === "login" ? "Sign Up" : "Sign In"}
                        </button>
                      </p>
                    </form>
                  </div>
                )}
              </div>

              {/* Comments List */}
              <div className="flex flex-col gap-6">
                {comments.map(comment => (
                  <div key={comment.id} className="flex gap-4">
                    {comment.authorPhoto ? (
                      <img src={comment.authorPhoto} alt={comment.authorName} className="w-10 h-10 rounded-full shrink-0 mt-1" referrerPolicy="no-referrer" loading="lazy" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center shrink-0 mt-1"><User className="w-5 h-5 text-slate-500" /></div>
                    )}
                    <div className="flex-grow">
                      <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl rounded-tl-none border border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-bold text-slate-900 dark:text-white">{comment.authorName}</span>
                          <span className="text-xs text-slate-500">{formatDate(comment.createdAt)}</span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{comment.content}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && (
                  <p className="text-center text-slate-500 dark:text-slate-400 py-8">No comments yet. Be the first to share your thoughts!</p>
                )}
              </div>
            </div>
          </article>

          {/* Right Sidebar (ToC) */}
          <div className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-32">
              <h3 className="font-bold text-slate-900 dark:text-white mb-4 uppercase tracking-wider text-xs">Table of Contents</h3>
              {toc.length > 0 ? (
                <ul className="flex flex-col gap-2 border-l-2 border-slate-100 dark:border-slate-800">
                  {toc.map((heading, idx) => (
                    <li key={idx} className={cn("transition-all", heading.level === 3 ? "ml-4" : "")}>
                      <a
                        href={`#${heading.id}`}
                        className={cn(
                          "block py-1 pl-4 -ml-[2px] border-l-2 text-sm transition-colors",
                          activeHeading === heading.id
                            ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400 font-medium"
                            : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                        )}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(heading.id)?.scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">No headings found.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className="mt-20 py-20 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <div className="container mx-auto px-6 max-w-7xl">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-10 text-center">You might also like</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedPosts.map((relatedPost) => (
                <Link key={relatedPost.id} to={`/blog/${relatedPost.slug || relatedPost.id}`} className="group bg-white dark:bg-slate-950 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-200 dark:border-slate-800 flex flex-col">
                  <div className="aspect-video overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {relatedPost.coverImageUrl ? (
                      <img src={relatedPost.coverImageUrl} alt={relatedPost.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" referrerPolicy="no-referrer" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">No Image</div>
                    )}
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 line-clamp-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{relatedPost.title}</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-sm flex items-center gap-2">
                      <Calendar className="w-3 h-3" /> {formatDate(relatedPost.publishedAt)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
