import { useContext, useEffect } from "react";
import { AuthContext } from "./contexts/AuthContext";
import "./App.css";

export default function App({ Page, access }) {
  const { token } = useContext(AuthContext);
  const redirect =
    access === "private" && !token
      ? "/auth"
      : access === "guest" && token
        ? "/home"
        : null;
  useEffect(() => {
    if (redirect) location.replace(redirect);
    function refresh(event) {
      if (event.persisted) location.reload();
    }
    window.addEventListener("pageshow", refresh);
    return () => window.removeEventListener("pageshow", refresh);
  }, [redirect]);
  if (redirect) return <main>Opening MeetUp…</main>;
  return <Page key={token} />;
}
