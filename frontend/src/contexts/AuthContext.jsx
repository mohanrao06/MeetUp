/* eslint-disable react-refresh/only-export-components */
import { createContext, useEffect, useState } from "react";
import api from "../services/apiClient";
export const AuthContext = createContext(null);
function read() {
  try {
    return JSON.parse(localStorage.getItem("meetup.session")) || {};
  } catch {
    return {};
  }
}
export function AuthProvider({ children }) {
  const [session, setSession] = useState(read);
  function clear() {
    localStorage.removeItem("meetup.session");
    setSession({});
  }
  useEffect(() => {
    const sync = () => setSession(read());
    window.addEventListener("storage", sync);
    const listener = api.interceptors.response.use(undefined, (error) => {
      const current = read().token;
      if (
        current &&
        error.response?.status === 401 &&
        error.config.headers.Authorization === "Bearer " + current
      )
        clear();
      return Promise.reject(error);
    });
    return () => {
      window.removeEventListener("storage", sync);
      api.interceptors.response.eject(listener);
    };
  }, []);
  function signIn(data) {
    localStorage.setItem("meetup.session", JSON.stringify(data));
    setSession(data);
  }
  function signOut() {
    api
      .post(
        "/logout",
        {},
        { headers: { Authorization: "Bearer " + session.token } },
      )
      .catch(() => {});
    clear();
  }
  return (
    <AuthContext.Provider value={{ ...session, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
