import { useContext, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import api from "../services/apiClient";
import Navbar from "../components/Navbar";
const client_id =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ??
  "326454314681-os0mum633mieogm810e6hvkmvvgstpg3.apps.googleusercontent.com";
const authOptions = { timeout: 90000 };
function authError(err) {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === "ECONNABORTED")
    return "MeetUp took too long to respond. Please try again.";
  if (!err.response)
    return "Cannot reach the MeetUp server. Check your connection and try again.";
  return "MeetUp is temporarily unavailable. Please try again shortly.";
}
export default function Auth() {
  const [query] = useSearchParams();
  const create = query.has("new");
  const { signIn } = useContext(AuthContext);
  const box = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!client_id) return;
    let active = true;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = () => {
      if (!active) return;
      const id = window.google.accounts.id;
      id.initialize({
        client_id,
        callback: async ({ credential }) => {
          if (!active) return;
          setBusy(true);
          setError("");
          try {
            const result = await api.post(
              "/google",
              { credential },
              authOptions,
            );
            if (active) signIn(result.data);
          } catch (err) {
            setError(authError(err));
            setBusy(false);
          }
        },
      });
      id.renderButton(box.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        width: 280,
      });
    };
    script.onerror = () =>
      setError("Google is unavailable. Try email sign-in.");
    document.head.append(script);
    return () => {
      active = false;
      script.remove();
    };
  }, [signIn]);
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    setError("");
    try {
      if (create) await api.post("/register", data, authOptions);
      signIn((await api.post("/login", data, authOptions)).data);
    } catch (err) {
      setError(authError(err));
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <main>
        <section className="card auth">
          <h1>{create ? "Create account" : "Welcome back"}</h1>
          <p>Host meetings and keep your history in one place.</p>
          {client_id && (
            <>
              <div ref={box} className="google" />
              <p>or use email</p>
            </>
          )}
          <form key={String(create)} onSubmit={submit}>
            {create && (
              <label>
                Name
                <input
                  required
                  name="name"
                  autoComplete="name"
                  maxLength={80}
                />
              </label>
            )}
            <label>
              Email
              <input required type="email" name="email" autoComplete="email" />
            </label>
            <label>
              Password
              <input
                required
                type="password"
                name="password"
                minLength={create ? 8 : 1}
                placeholder={create ? "At least 8 characters" : ""}
                autoComplete={create ? "new-password" : "current-password"}
              />
            </label>
            <small role="alert">{error}</small>
            <button disabled={busy}>
              {busy ? "Please wait…" : create ? "Create account" : "Sign in"}
            </button>
          </form>
          <Link
            onClick={() => setError("")}
            to={create ? "/auth" : "/auth?new"}
          >
            {create
              ? "Already registered? Sign in"
              : "New here? Create an account"}
          </Link>
        </section>
      </main>
    </>
  );
}
