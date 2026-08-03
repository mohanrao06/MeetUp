import { useContext } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import LandingPage from "./pages/landing";
import Authentication from "./pages/Authentication";
import VideoMeetComponent from "./pages/VideoMeet";
import Home from "./pages/home";
import History from "./pages/history";
import "./App.css";
import { AuthContext, AuthProvider } from "./contexts/AuthContext";

function AppRoutes() {
  const { token, userData } = useContext(AuthContext);
  const isAuthenticated = Boolean(token || userData?.email || userData?.name);

  return (
    <Routes>
      <Route path="/" element={isAuthenticated ? <Home /> : <LandingPage />} />
      <Route path="/landing" element={<LandingPage />} />
      <Route path="/auth" element={<Authentication />} />
      <Route path="/home" element={<Home />} />
      <Route path="/history" element={<History />} />
      <Route path="/:url" element={<VideoMeetComponent />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
