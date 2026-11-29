import { Routes, Route, Link, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Profile from "./pages/Profile.jsx";
import ItemDetail from "./pages/ItemDetail.jsx";
import PostItem from "./pages/PostItem.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Admin from "./pages/Admin.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import { PageSpinner } from "./components/Spinner.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { useLanguage } from "./context/LanguageContext.jsx";

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageSpinner />;
  if (!user || user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

function NotFound() {
  const { t } = useLanguage();
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-5xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
        404
      </h1>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        {t("notFound.text")}
      </p>
      <Link to="/" className="btn btn-primary mt-6">
        {t("notFound.back")}
      </Link>
    </div>
  );
}

export default function App() {
  const { t } = useLanguage();
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/items/:id" element={<ItemDetail />} />
          <Route
            path="/post"
            element={
              <ProtectedRoute>
                <PostItem />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <Admin />
              </AdminRoute>
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="*" element={<NotFound />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <footer className="border-t border-zinc-200/80 py-5 text-center text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
        {t("footer.text")}
      </footer>
    </div>
  );
}
