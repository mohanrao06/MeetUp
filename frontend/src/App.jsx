import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useContext, lazy, Suspense } from "react";
import { AuthContext, AuthProvider } from "./contexts/AuthContext";
import Landing from "./pages/landing";
import Auth from "./pages/Authentication";
import Home from "./pages/home";
import History from "./pages/history";
import "./App.css";
const Room = lazy(() => import("./pages/VideoMeet"));
function Pages() {
  const { token } = useContext(AuthContext);
  const home = token ? <Home key={token} /> : <Landing />;
  return (
    <Suspense fallback={<main>Opening meeting…</main>}>
      <Routes>
        <Route path="/" element={home} />
        <Route path="/home" element={<Navigate replace to="/" />} />
        <Route path="/landing" element={<Landing />} />
        <Route
          path="/auth"
          element={token ? <Navigate replace to="/" /> : <Auth />}
        />
        <Route
          path="/history"
          element={
            token ? <History key={token} /> : <Navigate replace to="/auth" />
          }
        />
        <Route path="/:url" element={<Room />} />
        <Route path="*" element={<Navigate replace to="/" />} />
      </Routes>
    </Suspense>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Pages />
      </AuthProvider>
    </BrowserRouter>
  );
}
