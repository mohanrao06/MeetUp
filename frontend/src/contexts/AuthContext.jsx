/* eslint-disable react-refresh/only-export-components */
import axios from "axios";
import { createContext, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

export const AuthContext = createContext(null);

const client = axios.create({
  baseURL: `${import.meta.env.VITE_BACKEND_URL || "http://localhost:3000"}/api/v1/users`,
});

const readStoredUser = () => {
  try {
    const stored = localStorage.getItem("userData");
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const navigate = useNavigate();
  // Initialise from localStorage so the first render already has the user
  // (avoids a "logged in then logged out" flash on refresh).
  const [userData, setUserData] = useState(readStoredUser);
  const [token, setToken] = useState(
    () => localStorage.getItem("token") || null
  );

  useEffect(() => {
    // If localStorage changed in another tab, keep the React state in sync.
    const onStorage = (e) => {
      if (e.key === "token") setToken(e.newValue || null);
      if (e.key === "userData")
        setUserData(e.newValue ? safeParse(e.newValue) : null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const handleRegister = async (name, email, password) => {
    if (!name || !email || !password) {
      throw new Error("All fields are required");
    }
    // Backend returns { message: "User regisstred.." } on success (status 201).
    const request = await client.post("/register", { name, email, password });
    return { message: request.data?.message || "Registration successful" };
  };

  const handleLogin = async (email, password) => {
    if (!email || !password) {
      throw new Error("Email and password are required");
    }
    const request = await client.post("/login", { email, password });
    if (request.status === 200 && request.data?.token) {
      const newToken = request.data.token;
      localStorage.setItem("token", newToken);
      setToken(newToken);
      const minimalUser = request.data?.user || { email };
      localStorage.setItem("userData", JSON.stringify(minimalUser));
      setUserData(minimalUser);
      return { token: newToken };
    }
    throw new Error(request.data?.message || "Login failed");
  };

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("userData");
    setToken(null);
    setUserData(null);
    navigate("/auth");
  }, [navigate]);

  // Get the user's meeting history. Backend exposes /get_all_activity (currently
  // a GET route defined in user.routes.js but not yet wired to a controller —
  // we still call it so once the backend is finished the call works as-is).
  const getHistoryOfUser = useCallback(async () => {
    if (!token) return [];
    try {
      const request = await client.get("/get_all_activity", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return request.data?.meetings ?? request.data ?? [];
    } catch (err) {
      console.error("getHistoryOfUser failed", err);
      return [];
    }
  }, [token]);

  // Add a meeting URL to the user's activity. Same caveat as above for the
  // backend route /add_to_activity.
  const addToUserHistory = useCallback(
    async (meetingCode, meetingTitle) => {
      if (!token || !meetingCode) return null;
      try {
        const request = await client.post(
          "/add_to_activity",
          { meeting_code: meetingCode, meeting_title: meetingTitle },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        return request.data ?? null;
      } catch (err) {
        console.error("addToUserHistory failed", err);
        return null;
      }
    },
    [token]
  );

  const data = {
    userData,
    setUserData,
    token,
    handleRegister,
    handleLogin,
    handleLogout,
    getHistoryOfUser,
    addToUserHistory,
  };

  return <AuthContext.Provider value={data}>{children}</AuthContext.Provider>;
};

function safeParse(json) {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}
