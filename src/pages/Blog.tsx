import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Filter, Clock, Calendar, Eye, X, ChevronLeft, ChevronRight, ChevronDown, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { collection, query, where, onSnapshot, Timestamp } from "firebase/firestore";
import { db } from "../firebase";
import { cn } from "../lib/utils";
import NewsletterForm from "../components/NewsletterForm";

// Types
export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt?: string;
  content: string;
  coverImageUrl?: string;
  category?: string;
  tags?: string[];
  publishedAt?: Timestamp;
  readTime?: number;
  viewCount?: number;
  isFeatured?: boolean;
  status: "published" | "draft";
}

type SortOption = "newest" | "oldest" | "most_read";

export default function Blog() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);

  const POSTS_PER_PAGE = 6; // Reduced since we have a sidebar now

  // Fetch posts with onSnapshot
  useEffect(() => {
    const q = query(
      collection(db, "posts"),
      where("status", "==", "published")
    );
    
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const fetchedPosts: Post[] = [];
      querySnapshot.forEach((doc) => {
        fetchedPosts.push({ id: doc.id, ...doc.data() } as Post);
      });
      setPosts(fetchedPosts);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching posts:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1); // Reset to page 1 on search
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Extract unique categories and tags
  const categories = useMemo(() => {
    const cats = new Set(posts.map(p => p.category).filter(Boolean) as string[]);
    return Array.from(cats);
  }, [posts]);

  const tags = useMemo(() => {
    const allTags = new Set<string>();
    posts.forEach(p => {
      if (p.tags) p.tags.forEach(t => allTags.add(t));
    });
    return Array.from(allTags);
  }, [posts]);

  // Filter and sort posts
  const filteredPosts = useMemo(() => {
    let result = [...posts];

    // Search filter
    if (debouncedSearch) {
      const lowerQuery = debouncedSearch.toLowerCase();
      result = result.filter(
        p => p.title.toLowerCase().includes(lowerQuery) || 
             (p.content && p.content.toLowerCase().includes(lowerQuery)) ||
             (p.excerpt && p.excerpt.toLowerCase().includes(lowerQuery))
      );
    }

    // Category filter
    if (selectedCategory) {
      result = result.filter(p => p.category === selectedCategory);
    }

    // Tag filter
    if (selectedTag) {
      result = result.filter(p => p.tags?.includes(selectedTag));
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === "newest") {
        return (b.publishedAt?.toMillis() || 0) - (a.publishedAt?.toMillis() || 0);
      } else if (sortBy === "oldest") {
        return (a.publishedAt?.toMillis() || 0) - (b.publishedAt?.toMillis() || 0);
      } else if (sortBy === "most_read") {
        return (b.viewCount || 0) - (a.viewCount || 0);
      }
      return 0;
    });

    return result;
  }, [posts, debouncedSearch, selectedCategory, selectedTag, sortBy]);

  // Pagination
  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE);
  const currentPosts = filteredPosts.slice(
    (currentPage - 1) * POSTS_PER_PAGE,
    currentPage * POSTS_PER_PAGE
  );

  const formatDate = (timestamp?: Timestamp) => {
    if (!timestamp) return "Unknown date";
    return timestamp.toDate().toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  const handleCategorySelect = (cat: string | null) => {
    setSelectedCategory(cat);
    setCurrentPage(1);
  };

  const handleTagSelect = (tag: string | null) => {
    setSelectedTag(tag);
    setIsTagDropdownOpen(false);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-24 pb-20">
      <div className="container mx-auto px-6 max-w-7xl">
        
        {/* Page Header */}
        <div className="mb-12 text-center md:text-left flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-3 justify-center md:justify-start"
            >
              All Posts
              <span className="inline-block w-3 h-3 rounded-full bg-indigo-600 dark:bg-indigo-400"></span>
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-slate-600 dark:text-slate-400 text-lg"
            >
              Thoughts, tutorials, and insights.
            </motion.p>
          </div>
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="text-sm font-medium text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-4 py-2 rounded-full border border-slate-200 dark:border-slate-800 shadow-sm inline-flex items-center gap-2 self-center md:self-auto"
          >
            <BookOpenIcon className="w-4 h-4" />
            {filteredPosts.length} {filteredPosts.length === 1 ? 'post' : 'posts'}
          </motion.div>
        </div>

        <div className="flex flex-col lg:flex-row gap-10">
          {/* Main Content */}
          <div className="flex-1">
            {/* Search and Filters */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-800 mb-10">
              <div className="flex flex-col lg:flex-row gap-6">
                
                {/* Search Bar */}
                <div className="flex-grow relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search articles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery("")}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-4">
                  {/* Sort Dropdown */}
                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="appearance-none bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 py-3 pl-4 pr-10 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer font-medium text-sm"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                      <option value="most_read">Most Read</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                  </div>

                  {/* Tag Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setIsTagDropdownOpen(!isTagDropdownOpen)}
                      className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 py-3 px-4 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-medium text-sm"
                    >
                      <Filter className="w-4 h-4" />
                      {selectedTag ? `Tag: ${selectedTag}` : "Filter by Tag"}
                      <ChevronDown className="w-4 h-4 ml-1" />
                    </button>
                    
                    <AnimatePresence>
                      {isTagDropdownOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="absolute z-20 top-full mt-2 right-0 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl py-2 max-h-60 overflow-y-auto"
                        >
                          <button
                            onClick={() => handleTagSelect(null)}
                            className={cn(
                              "w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors",
                              !selectedTag ? "text-indigo-600 dark:text-indigo-400 font-medium" : "text-slate-700 dark:text-slate-300"
                            )}
                          >
                            All Tags
                          </button>
                          {tags.map(tag => (
                            <button
                              key={tag}
                              onClick={() => handleTagSelect(tag)}
                              className={cn(
                                "w-full text-left px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors",
                                selectedTag === tag ? "text-indigo-600 dark:text-indigo-400 font-medium" : "text-slate-700 dark:text-slate-300"
                              )}
                            >
                              {tag}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>

              {/* Category Pills */}
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  onClick={() => handleCategorySelect(null)}
                  className={cn(
                    "px-4 py-1.5 rounded-full text-sm font-medium transition-colors border",
                    !selectedCategory 
                      ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white" 
                      : "bg-transparent text-slate-600 border-slate-200 hover:border-slate-300 dark:text-slate-400 dark:border-slate-700 dark:hover:border-slate-600"
                  )}
                >
                  All
                </button>
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => handleCategorySelect(cat)}
                    className={cn(
                      "px-4 py-1.5 rounded-full text-sm font-medium transition-colors border",
                      selectedCategory === cat
                        ? "bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500" 
                        : "bg-transparent text-slate-600 border-slate-200 hover:border-slate-300 dark:text-slate-400 dark:border-slate-700 dark:hover:border-slate-600"
                    )}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Active Filters Badges */}
              {(selectedCategory || selectedTag || debouncedSearch) && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2 items-center">
                  <span className="text-sm text-slate-500 dark:text-slate-400 mr-2">Active filters:</span>
                  
                  {debouncedSearch && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                      Search: "{debouncedSearch}"
                      <button onClick={() => setSearchQuery("")} className="hover:text-red-500 ml-1"><X className="w-3 h-3" /></button>
                    </span>
                  )}
                  
                  {selectedCategory && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                      Category: {selectedCategory}
                      <button onClick={() => handleCategorySelect(null)} className="hover:text-red-500 ml-1"><X className="w-3 h-3" /></button>
                    </span>
                  )}

                  {selectedTag && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-900/30 text-xs font-medium text-purple-700 dark:text-purple-300">
                      Tag: {selectedTag}
                      <button onClick={() => handleTagSelect(null)} className="hover:text-red-500 ml-1"><X className="w-3 h-3" /></button>
                    </span>
                  )}

                  <button 
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory(null);
                      setSelectedTag(null);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white underline ml-2"
                  >
                    Clear all
                  </button>
                </div>
              )}
            </div>

            {/* Posts Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="animate-pulse bg-white dark:bg-slate-900 rounded-2xl h-[400px] border border-slate-100 dark:border-slate-800"></div>
                ))}
              </div>
            ) : filteredPosts.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 border-dashed"
              >
                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No results found</h3>
                <p className="text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  We couldn't find any posts matching your current filters. Try adjusting your search or clearing filters.
                </p>
                <button 
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory(null);
                    setSelectedTag(null);
                  }}
                  className="mt-6 px-6 py-2 bg-indigo-600 text-white rounded-full font-medium hover:bg-indigo-700 transition-colors"
                >
                  Clear Filters
                </button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <AnimatePresence mode="popLayout">
                  {currentPosts.map((post, idx) => (
                    <motion.article
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      transition={{ duration: 0.3, delay: idx * 0.05 }}
                      key={post.id}
                      className="group bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border border-slate-200 dark:border-slate-800 flex flex-col h-full"
                    >
                      <Link to={`/blog/${post.slug || post.id}`} className="block relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-800">
                        {post.coverImageUrl ? (
                          <img
                            src={post.coverImageUrl}
                            alt={post.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            referrerPolicy="no-referrer"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <BookOpenIcon className="w-12 h-12 opacity-20" />
                          </div>
                        )}
                        {post.category && (
                          <div className="absolute top-4 left-4">
                            <span className="px-3 py-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 rounded-full shadow-sm">
                              {post.category}
                            </span>
                          </div>
                        )}
                      </Link>
                      <div className="p-6 flex flex-col flex-grow">
                        <Link to={`/blog/${post.slug || post.id}`} className="group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3 line-clamp-2">{post.title}</h3>
                        </Link>
                        <p className="text-slate-600 dark:text-slate-400 text-sm line-clamp-2 mb-6 flex-grow">
                          {post.excerpt || post.content.substring(0, 100) + "..."}
                        </p>
                        
                        <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <img 
                                src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=100&auto=format&fit=crop" 
                                alt="Abir Abdullah" 
                                className="w-6 h-6 rounded-full"
                                referrerPolicy="no-referrer"
                              />
                              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Abir Abdullah</span>
                            </div>
                            {post.viewCount !== undefined && (
                              <div className="flex items-center gap-1 text-xs text-slate-500">
                                <Eye className="w-3 h-3" /> {post.viewCount}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {formatDate(post.publishedAt)}</span>
                            {post.readTime && (
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {post.readTime} min read</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* Pagination */}
            {!loading && totalPages > 1 && (
              <div className="mt-16 flex items-center justify-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-1">
                  {[...Array(totalPages)].map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={cn(
                        "w-10 h-10 rounded-full text-sm font-medium transition-colors",
                        currentPage === i + 1
                          ? "bg-indigo-600 text-white"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      )}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-full border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="w-full lg:w-80 shrink-0 space-y-8">
            {/* Newsletter Widget */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 border border-indigo-100 dark:border-indigo-800/30 rounded-2xl p-6 shadow-sm">
              <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-xl flex items-center justify-center mb-4 shadow-sm">
                <Mail className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Subscribe to Newsletter</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                Get the latest posts delivered right to your inbox. No spam, ever.
              </p>
              <NewsletterForm className="max-w-full" buttonText="Subscribe" />
            </div>

            {/* Categories Widget */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Categories</h3>
              <div className="flex flex-col gap-2">
                {categories.map(cat => {
                  const count = posts.filter(p => p.category === cat).length;
                  return (
                    <button
                      key={cat}
                      onClick={() => handleCategorySelect(cat)}
                      className="flex items-center justify-between group"
                    >
                      <span className={cn(
                        "text-sm transition-colors",
                        selectedCategory === cat 
                          ? "text-indigo-600 dark:text-indigo-400 font-medium" 
                          : "text-slate-600 dark:text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
                      )}>
                        {cat}
                      </span>
                      <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-1 rounded-full group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/30 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Popular Tags Widget */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Popular Tags</h3>
              <div className="flex flex-wrap gap-2">
                {tags.slice(0, 15).map(tag => (
                  <button
                    key={tag}
                    onClick={() => handleTagSelect(tag)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border",
                      selectedTag === tag
                        ? "bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500"
                        : "bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700"
                    )}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper icon component since BookOpen isn't imported at the top
function BookOpenIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}
