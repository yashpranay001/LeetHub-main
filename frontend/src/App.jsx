import React, { Suspense, lazy, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import { useAuthStore } from "./store/useAuthStore";
import { Loader } from "lucide-react";
import Layout from "./layout/Layout";
import AdminRoute from "./components/AdminRoute";

const HomePage = lazy(() => import("./page/HomePage"));
const LoginPage = lazy(() => import("./page/LoginPage"));
const SignUpPage = lazy(() => import("./page/SignUpPage"));
const AddProblem = lazy(() => import("./page/AddProblem"));
const ProblemPage = lazy(() => import("./page/ProblemPage"));
const ProfilePage = lazy(() => import("./page/ProfilePage"));
const LandingPage = lazy(() => import("./page/LandingPage"));
const PlaylistsPage = lazy(() => import("./page/PlaylistsPage"));

const App = () => {
  const { authUser, checkAuth, isCheckingAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isCheckingAuth && !authUser) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader className="size-10 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden">
      <Toaster />
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-screen">
            <Loader className="size-10 animate-spin" />
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route
              index
              element={<Navigate to="/home" replace />}
            />
            <Route
              path="/home"
              element={<LandingPage />}
            />
            <Route
              path="/problems"
              element={authUser ? <HomePage /> : <Navigate to="/login" />}
            />
            <Route
              path="/playlists"
              element={authUser ? <PlaylistsPage /> : <Navigate to="/login" />}
            />
            <Route
              path="/profile"
              element={authUser ? <ProfilePage /> : <Navigate to={"/login"} />}
            />
          </Route>

          <Route
            path="/login"
            element={!authUser ? <LoginPage /> : <Navigate to={"/home"} />}
          />

          <Route
            path="/signup"
            element={!authUser ? <SignUpPage /> : <Navigate to={"/home"} />}
          />

          <Route
            path="/problem/:id"
            element={authUser ? <ProblemPage /> : <Navigate to={"/login"} />}
          />

          <Route element={<AdminRoute />}>
            <Route
              path="/add-problem"
              element={authUser ? <AddProblem /> : <Navigate to="/" />}
            />
            <Route
              path="/admin/edit-problem/:id"
              element={authUser ? <AddProblem /> : <Navigate to="/" />}
            />
          </Route>
        </Routes>
      </Suspense>
    </div>
  );
};

export default App;
