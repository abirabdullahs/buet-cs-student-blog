import { useState, useEffect } from "react";
import { collection, query, getDocs, orderBy, limit, Timestamp } from "firebase/firestore";
import { db } from "../../firebase";
import { FileText, Eye, Users, Plus, ArrowRight, Activity } from "lucide-react";
import { Link } from "react-router-dom";
import { Post } from "../Blog";
import { cn } from "../../lib/utils";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalPosts: 0,
    published: 0,
    drafts: 0,
    totalViews: 0,
    subscribers: 0 // Mocked for now
  });
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // Fetch all posts for stats
        const postsSnapshot = await getDocs(collection(db, "posts"));
        let published = 0;
        let drafts = 0;
        let views = 0;
        
        postsSnapshot.forEach(doc => {
          const data = doc.data() as Post;
          if (data.status === "published") published++;
          if (data.status === "draft") drafts++;
          views += (data.viewCount || 0);
        });

        setStats({
          totalPosts: postsSnapshot.size,
          published,
          drafts,
          totalViews: views,
          subscribers: 142 // Mock data
        });

        // Fetch recent posts
        const recentQ = query(
          collection(db, "posts"),
          orderBy("publishedAt", "desc"),
          limit(5)
        );
        const recentSnapshot = await getDocs(recentQ);
        const recent: Post[] = [];
        recentSnapshot.forEach(doc => {
          recent.push({ id: doc.id, ...doc.data() } as Post);
        });
        setRecentPosts(recent);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const statCards = [
    { title: "Total Posts", value: stats.totalPosts, icon: FileText, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-100 dark:bg-blue-900/30" },
    { title: "Published", value: stats.published, icon: FileText, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-100 dark:bg-emerald-900/30" },
    { title: "Drafts", value: stats.drafts, icon: FileText, color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-100 dark:bg-amber-900/30" },
    { title: "Total Views", value: stats.totalViews, icon: Eye, color: "text-purple-600 dark:text-purple-400", bg: "bg-purple-100 dark:bg-purple-900/30" },
    { title: "Subscribers", value: stats.subscribers, icon: Users, color: "text-pink-600 dark:text-pink-400", bg: "bg-pink-100 dark:bg-pink-900/30" },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome back to your admin panel.</p>
        </div>
        <Link
          to="/admin/posts/new"
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" />
          New Post
        </Link>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
        {statCards.map((stat, idx) => (
          <div key={idx} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center text-center">
            <div className={cn("w-12 h-12 rounded-full flex items-center justify-center mb-4", stat.bg)}>
              <stat.icon className={cn("w-6 h-6", stat.color)} />
            </div>
            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">{stat.value}</h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{stat.title}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Posts */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Recent Posts
            </h2>
            <Link to="/admin/posts" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentPosts.length > 0 ? (
              recentPosts.map(post => (
                <div key={post.id} className="p-6 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="flex-1 min-w-0 pr-4">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white truncate mb-1">{post.title}</h3>
                    <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-xs font-medium",
                        post.status === "published" 
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" 
                          : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                      )}>
                        {post.status}
                      </span>
                      {post.publishedAt && <span>{post.publishedAt.toDate().toLocaleDateString()}</span>}
                      <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {post.viewCount || 0}</span>
                    </div>
                  </div>
                  <Link
                    to={`/admin/posts/${post.id}/edit`}
                    className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors shrink-0"
                  >
                    Edit
                  </Link>
                </div>
              ))
            ) : (
              <div className="p-12 text-center text-slate-500 dark:text-slate-400">
                No posts found. Create your first post!
              </div>
            )}
          </div>
        </div>

        {/* Activity Log */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Activity Log
            </h2>
          </div>
          <div className="p-6">
            <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 dark:before:via-slate-800 before:to-transparent">
              {/* Mock Activity Items */}
              {[
                { action: "Published a new post", target: "Understanding React Hooks", time: "2 hours ago", color: "bg-emerald-500" },
                { action: "Updated post", target: "Tailwind CSS Best Practices", time: "5 hours ago", color: "bg-blue-500" },
                { action: "New subscriber", target: "john@example.com", time: "1 day ago", color: "bg-pink-500" },
                { action: "Deleted draft", target: "Untitled Post", time: "2 days ago", color: "bg-red-500" },
              ].map((item, i) => (
                <div key={i} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className={cn("flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-sm", item.color)}>
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 shadow-sm">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{item.action}</div>
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.time}</div>
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-300">{item.target}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
