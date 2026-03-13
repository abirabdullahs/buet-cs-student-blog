/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { AnimatePresence } from "motion/react";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import Home from "./pages/Home";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import AdminLayout from "./pages/admin/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import PostList from "./pages/admin/PostList";
import PostEditor from "./pages/admin/PostEditor";
import Subscribers from "./pages/admin/Subscribers";
import Settings from "./pages/admin/Settings";
import PageWrapper from "./components/PageWrapper";
import NotFound from "./pages/NotFound";
import BackToTop from "./components/BackToTop";

// Placeholder components for other routes
const Placeholder = ({ title }: { title: string }) => (
  <PageWrapper className="min-h-screen pt-32 pb-20 flex items-center justify-center bg-white dark:bg-slate-950">
    <h1 className="text-4xl font-bold text-slate-900 dark:text-white">{title} Page Coming Soon</h1>
  </PageWrapper>
);

function AnimatedRoutes() {
  const location = useLocation();
  
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* Admin Routes (No Navbar/Footer) */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="posts" element={<PostList />} />
          <Route path="posts/new" element={<PostEditor />} />
          <Route path="posts/:id/edit" element={<PostEditor />} />
          <Route path="subscribers" element={<Subscribers />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Public Routes */}
        <Route path="*" element={
          <>
            <Navbar />
            <div className="flex-grow">
              <Routes location={location} key={location.pathname}>
                <Route path="/" element={<PageWrapper><Home /></PageWrapper>} />
                <Route path="/blog" element={<PageWrapper><Blog /></PageWrapper>} />
                <Route path="/blog/:id" element={<PageWrapper><BlogPost /></PageWrapper>} />
                <Route path="/projects" element={<Placeholder title="Projects" />} />
                <Route path="/about" element={<Placeholder title="About" />} />
                <Route path="*" element={<PageWrapper><NotFound /></PageWrapper>} />
              </Routes>
            </div>
            <Footer />
            <BackToTop />
          </>
        } />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ThemeProvider defaultTheme="dark">
      <BrowserRouter>
        <div className="flex flex-col min-h-screen font-sans text-slate-900 dark:text-slate-50 bg-white dark:bg-slate-950 transition-colors duration-300">
          <AnimatedRoutes />
        </div>
      </BrowserRouter>
    </ThemeProvider>
  );
}
