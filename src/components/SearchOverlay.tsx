import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, X, Clock, FileText, Folder, ArrowRight, Image as ImageIcon } from "lucide-react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import { Post } from "../pages/Blog";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "../lib/utils";

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Load recent searches
  useEffect(() => {
    const saved = localStorage.getItem("recentSearches");
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse recent searches", e);
      }
    }
  }, []);

  // Fetch all published posts once when opened
  useEffect(() => {
    if (isOpen && allPosts.length === 0) {
      const fetchPosts = async () => {
        try {
          const q = query(collection(db, "posts"), where("status", "==", "published"));
          const snapshot = await getDocs(q);
          const posts: Post[] = [];
          snapshot.forEach(doc => {
            posts.push({ id: doc.id, ...doc.data() } as Post);
          });
          setAllPosts(posts);
        } catch (error) {
          console.error("Error fetching posts for search:", error);
        }
      };
      fetchPosts();
    }
  }, [isOpen, allPosts.length]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
      setSearchQuery("");
      setDebouncedQuery("");
    }
    return () => { document.body.style.overflow = "auto"; };
  }, [isOpen]);

  // Debounce search
  useEffect(() => {
    setLoading(true);
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setLoading(false);
      setSelectedIndex(0);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const saveRecentSearch = (term: string) => {
    if (!term.trim()) return;
    const updated = [term, ...recentSearches.filter(s => s !== term)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem("recentSearches", JSON.stringify(updated));
  };

  const removeRecentSearch = (term: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = recentSearches.filter(s => s !== term);
    setRecentSearches(updated);
    localStorage.setItem("recentSearches", JSON.stringify(updated));
  };

  // Filter results
  const results = allPosts.filter(post => {
    if (!debouncedQuery.trim()) return false;
    const q = debouncedQuery.toLowerCase();
    return (
      post.title?.toLowerCase().includes(q) ||
      post.excerpt?.toLowerCase().includes(q) ||
      post.category?.toLowerCase().includes(q) ||
      post.tags?.some(t => t.toLowerCase().includes(q))
    );
  });

  // Group results
  const categories = Array.from(new Set(results.map(p => p.category).filter(Boolean))) as string[];
  const posts = results;

  const totalItems = categories.length + posts.length;

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % (totalItems || 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + (totalItems || 1)) % (totalItems || 1));
      } else if (e.key === "Enter" && totalItems > 0) {
        e.preventDefault();
        if (selectedIndex < categories.length) {
          // Navigate to category
          const cat = categories[selectedIndex];
          saveRecentSearch(debouncedQuery);
          navigate(`/blog?category=${cat}`);
          onClose();
        } else {
          // Navigate to post
          const post = posts[selectedIndex - categories.length];
          saveRecentSearch(debouncedQuery);
          navigate(`/blog/${post.slug || post.id}`);
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, totalItems, categories, posts, debouncedQuery, navigate, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex flex-col bg-slate-900/40 backdrop-blur-sm p-4 sm:p-6 md:p-12"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="w-full max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-full"
            onClick={e => e.stopPropagation()}
          >
            {/* Search Input */}
            <div className="relative flex items-center p-4 border-b border-slate-200 dark:border-slate-800">
              <Search className="w-6 h-6 text-slate-400 ml-2 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search posts, categories, tags..."
                className="w-full bg-transparent border-none text-xl text-slate-900 dark:text-white px-4 py-2 focus:outline-none focus:ring-0 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
              <button 
                onClick={onClose}
                className="p-2 ml-2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-xs font-medium uppercase tracking-wider hidden sm:block"
              >
                ESC
              </button>
            </div>

            {/* Results Area */}
            <div className="flex-1 overflow-y-auto p-2 sm:p-4">
              {!searchQuery.trim() ? (
                // Recent Searches
                <div className="p-4">
                  {recentSearches.length > 0 ? (
                    <>
                      <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Recent Searches</h3>
                      <div className="space-y-1">
                        {recentSearches.map((term, idx) => (
                          <button
                            key={idx}
                            onClick={() => setSearchQuery(term)}
                            className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group text-left"
                          >
                            <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                              <Clock className="w-4 h-4 text-slate-400" />
                              <span>{term}</span>
                            </div>
                            <X 
                              className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all" 
                              onClick={(e) => removeRecentSearch(term, e)}
                            />
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                      <Search className="w-12 h-12 mx-auto mb-4 opacity-20" />
                      <p>Start typing to search...</p>
                    </div>
                  )}
                </div>
              ) : loading ? (
                // Loading State
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
                </div>
              ) : totalItems === 0 ? (
                // No Results
                <div className="text-center py-16 px-4">
                  <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Search className="w-10 h-10 text-slate-400" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No results found</h3>
                  <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    We couldn't find anything matching "{debouncedQuery}". Try adjusting your search terms.
                  </p>
                </div>
              ) : (
                // Results
                <div className="space-y-6 p-2">
                  {categories.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 px-2">Categories</h3>
                      <div className="space-y-1">
                        {categories.map((cat, idx) => {
                          const isSelected = selectedIndex === idx;
                          return (
                            <Link
                              key={cat}
                              to={`/blog?category=${cat}`}
                              onClick={() => { saveRecentSearch(debouncedQuery); onClose(); }}
                              className={cn(
                                "flex items-center justify-between p-3 rounded-xl transition-colors",
                                isSelected 
                                  ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300" 
                                  : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                              )}
                              onMouseEnter={() => setSelectedIndex(idx)}
                            >
                              <div className="flex items-center gap-3">
                                <Folder className={cn("w-5 h-5", isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400")} />
                                <span className="font-medium">{cat}</span>
                              </div>
                              <ArrowRight className={cn("w-4 h-4", isSelected ? "opacity-100" : "opacity-0")} />
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {posts.length > 0 && (
                    <div>
                      <h3 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3 px-2">Posts</h3>
                      <div className="space-y-1">
                        {posts.map((post, idx) => {
                          const globalIdx = idx + categories.length;
                          const isSelected = selectedIndex === globalIdx;
                          return (
                            <Link
                              key={post.id}
                              to={`/blog/${post.slug || post.id}`}
                              onClick={() => { saveRecentSearch(debouncedQuery); onClose(); }}
                              className={cn(
                                "flex items-center gap-4 p-3 rounded-xl transition-colors",
                                isSelected 
                                  ? "bg-indigo-50 dark:bg-indigo-900/30" 
                                  : "hover:bg-slate-100 dark:hover:bg-slate-800"
                              )}
                              onMouseEnter={() => setSelectedIndex(globalIdx)}
                            >
                              <div className="w-16 h-16 rounded-lg bg-slate-200 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                                {post.coverImageUrl ? (
                                  <img src={post.coverImageUrl} alt={post.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
                                ) : (
                                  <ImageIcon className="w-6 h-6 text-slate-400" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className={cn(
                                  "font-bold truncate mb-1",
                                  isSelected ? "text-indigo-700 dark:text-indigo-300" : "text-slate-900 dark:text-white"
                                )}>
                                  {post.title}
                                </h4>
                                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                  {post.category && <span className="font-medium">{post.category}</span>}
                                  {post.category && <span>•</span>}
                                  <span>{post.publishedAt ? post.publishedAt.toDate().toLocaleDateString() : "Draft"}</span>
                                </div>
                              </div>
                              <ArrowRight className={cn("w-4 h-4 shrink-0", isSelected ? "text-indigo-600 dark:text-indigo-400 opacity-100" : "opacity-0")} />
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 hidden sm:flex">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-sm">↑</kbd> <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-sm">↓</kbd> to navigate</span>
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-sm">Enter</kbd> to select</span>
                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-sm">Esc</kbd> to close</span>
              </div>
              <div>{totalItems} results</div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
