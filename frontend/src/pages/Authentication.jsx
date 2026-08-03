import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuthContext } from "../contexts/AuthContext";

/**
 * Design notes (MeetUp auth screen)
 * ----------------------------------
 * Palette:
 *   - Ink navy    #0F1024  (left panel background)
 *   - Violet      #6D5EF0  (primary action / brand)
 *   - Violet deep #4C3FD6  (hover / gradient end)
 *   - Signal teal #35D0BA  (the "live" presence dot — the one accent color)
 *   - Paper       #FFFFFF / #F6F5FB (right panel)
 *   - Ink text    #1B1830
 * Type: "Space Grotesk" for display (geometric, a little technical — fits a
 *   video/meeting product), "Inter" for body and form UI.
 * Signature element: a loose grid of "tiles" on the left, standing in for
 *   participant thumbnails in a call. One tile is labelled YOU and carries a
 *   slow-pulsing live dot — a small nod to what the product actually does,
 *   instead of a generic gradient blob.
 */

function GoogleMark({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 35 24 35c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.6 5 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.2-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l5.7-5.7C34.6 7 29.6 5 24 5c-7.6 0-14.2 4.3-17.7 10.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 43c5.5 0 10.4-2.1 14.2-5.6l-6.6-5.5C29.6 33.5 27 34.5 24 34.5c-5.3 0-9.7-3.4-11.3-8.1l-6.6 5.1C9.7 38.6 16.3 43 24 43z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.3 5.6l6.6 5.5C41.6 36.6 44 30.9 44 24c0-1.2-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}

const TILES = [
  { top: "6%", left: "8%", w: 108, h: 78, delay: "0s", label: null },
  { top: "4%", left: "58%", w: 92, h: 92, delay: "0.4s", label: null },
  { top: "24%", left: "30%", w: 130, h: 96, delay: "0.9s", label: "YOU", live: true },
  { top: "40%", left: "3%", w: 84, h: 84, delay: "1.3s", label: null },
  { top: "56%", left: "62%", w: 116, h: 84, delay: "0.2s", label: null },
  { top: "70%", left: "20%", w: 96, h: 96, delay: "1.7s", label: null },
  { top: "78%", left: "48%", w: 78, h: 78, delay: "1.1s", label: null },
];

export default function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");



const { handleRegister, handleLogin, handleLogout, userData, token } =
  useContext(AuthContext);

const handleAuth = async (e) => {
  e.preventDefault(); // Prevent page refresh

  setError("");
  setMessage("");

  try {
    if (mode === "login") {
      const result = await handleLogin(email, password);
      if (result?.token) {
        setMessage("Login successful");
        // Redirect into the meeting lobby. The URL param "home" sends the
        // user straight into a new meeting room; without it, drop them on
        // the landing page.
        navigate("/home");
      } else {
        setMessage("Login successful");
      }
    } else {
      if (password !== confirm) {
        setError("Passwords do not match");
        return;
      }

      const result = await handleRegister(name, email, password);
      setMessage(result?.message || "Registration successful");
      setError("");
      setMode("login");
      setPassword("");
      setConfirm("");
    }
  } catch (err) {
    console.log(err);
    setError(
      err.response?.data?.message ||
        err.response?.data?.messsage || // tolerate the backend's typo
        err.message ||
        "Something went wrong"
    );
  }
};

function handleGoogle() {
  setError("");
  // TODO: wire up the real Google OAuth flow once the backend supports it.
  setMessage(
    mode === "login"
      ? "(Demo) Redirecting to Google sign-in — no backend connected."
      : "(Demo) Redirecting to Google sign-up — no backend connected."
  );
}

function handleLogoutClick() {
  handleLogout();
  setMessage("Signed out");
  setError("");
}

  return (
    <div className="min-h-screen grid grid-cols-12 bg-white">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap');
        .font-display { font-family: 'Space Grotesk', sans-serif; }
        .font-body { font-family: 'Inter', sans-serif; }
        @keyframes tile-pulse {
          0%, 100% { opacity: 0.55; transform: translateY(0px); }
          50% { opacity: 0.9; transform: translateY(-4px); }
        }
        @keyframes live-dot {
          0%, 100% { box-shadow: 0 0 0 0 rgba(53,208,186,0.55); }
          50% { box-shadow: 0 0 0 6px rgba(53,208,186,0); }
        }
        .tile { animation: tile-pulse 6s ease-in-out infinite; }
        .live-dot { animation: live-dot 1.8s ease-in-out infinite; }
      `}</style>

      {/* LEFT — brand / video-tile field */}
      <div className="col-span-12 lg:col-span-7 relative overflow-hidden bg-[#0F1024] flex items-center">
        {/* tile grid */}
        <div className="absolute inset-0">
          {TILES.map((t, i) => (
            <div
              key={i}
              className="tile absolute rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm"
              style={{
                top: t.top,
                left: t.left,
                width: t.w,
                height: t.h,
                animationDelay: t.delay,
              }}
            >
              {t.label && (
                <div className="h-full w-full flex items-end p-2">
                  <span className="font-body text-[11px] text-white/70 flex items-center gap-1.5">
                    {t.live && (
                      <span className="live-dot inline-block h-1.5 w-1.5 rounded-full bg-[#35D0BA]" />
                    )}
                    {t.label}
                  </span>
                </div>
              )}
            </div>
          ))}
          <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#6D5EF0] opacity-20 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-[#35D0BA] opacity-10 blur-3xl" />
        </div>

        <div className="relative z-10 container-x px-10 sm:px-16 max-w-xl">
          <div className="inline-flex items-center gap-2 mb-8">
            <span className="h-2.5 w-2.5 rounded-full bg-[#35D0BA]" />
            <span className="font-body text-xs tracking-[0.2em] uppercase text-white/60">
              MeetUp
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.08] text-white">
            Connect. Collaborate.
            <br />
            Meet anywhere.
          </h1>
          <p className="font-body mt-5 max-w-md text-base leading-relaxed text-white/60">
            Secure, high-quality video meetings with screen sharing, real-time
            chat, and seamless collaboration — all from your browser.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#start"
              className="font-body group inline-flex items-center justify-center gap-2 rounded-lg bg-[#6D5EF0] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4C3FD6]"
            >
              Start meeting
              <ArrowRight
                size={15}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </a>
            <a
              href="#join"
              className="font-body inline-flex items-center justify-center rounded-lg border border-white/15 px-5 py-3 text-sm font-semibold text-white/90 hover:bg-white/5"
            >
              Join meeting
            </a>
          </div>

          <p className="font-body mt-6 text-sm text-white/40">
            Free for personal use · No credit card required
          </p>
        </div>
      </div>

      {/* RIGHT — auth card */}
      <div className="col-span-12 lg:col-span-5 flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 bg-[#F6F5FB]">
        <div className="mx-auto w-full max-w-sm">
          <div className="flex items-center gap-1 rounded-xl bg-[#EAE8F7] p-1">
            <button
              onClick={() => setMode("login")}
              className={`font-body flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                mode === "login"
                  ? "bg-white text-[#1B1830] shadow-sm"
                  : "text-[#5B5876] hover:text-[#1B1830]"
              }`}
            >
              Sign in
            </button>
            <button
              onClick={() => setMode("register")}
              className={`font-body flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                mode === "register"
                  ? "bg-white text-[#1B1830] shadow-sm"
                  : "text-[#5B5876] hover:text-[#1B1830]"
              }`}
            >
              Create account
            </button>
          </div>

          <div className="mt-6 rounded-2xl border border-[#E5E2F3] bg-white p-7 shadow-[0_8px_30px_rgba(15,16,36,0.06)]">
            <h2 className="font-display text-xl font-semibold text-[#1B1830]">
              {mode === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="font-body mt-1 text-sm text-[#5B5876]">
              {mode === "login"
                ? "Sign in to join or start a meeting."
                : "Takes less than a minute."}
            </p>

            {error && (
              <div className="font-body mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">
                {error}
              </div>
            )}
            {message && (
              <div className="font-body mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                {message}
              </div>
            )}

            {token && userData && (
              <div className="font-body mt-4 flex items-center justify-between rounded-lg bg-[#F6F5FB] px-3 py-2 text-xs text-[#5B5876]">
                <span>Signed in as {userData.email}</span>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="font-medium text-[#6D5EF0] hover:text-[#4C3FD6]"
                >
                  Sign out
                </button>
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleAuth} className="font-body mt-5 space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-[#1B1830]">
                    Email address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-[#DEDAF0] bg-white px-3 py-2.5 text-sm text-[#1B1830] placeholder:text-[#A6A2C2] focus:border-[#6D5EF0] focus:outline-none focus:ring-2 focus:ring-[#6D5EF0]/20"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="password" className="block text-sm font-medium text-[#1B1830]">
                      Password
                    </label>
                    <a href="#forgot" className="text-xs font-medium text-[#6D5EF0] hover:text-[#4C3FD6]">
                      Forgot?
                    </a>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-[#DEDAF0] bg-white px-3 py-2.5 text-sm text-[#1B1830] placeholder:text-[#A6A2C2] focus:border-[#6D5EF0] focus:outline-none focus:ring-2 focus:ring-[#6D5EF0]/20"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-gradient-to-r from-[#6D5EF0] to-[#4C3FD6] px-3 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                 
                >
                  Sign in
                </button>
              </form>
            ) : (
              <form onSubmit={handleAuth} className="font-body mt-5 space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-[#1B1830]">
                    Full name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-[#DEDAF0] bg-white px-3 py-2.5 text-sm text-[#1B1830] placeholder:text-[#A6A2C2] focus:border-[#6D5EF0] focus:outline-none focus:ring-2 focus:ring-[#6D5EF0]/20"
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-[#1B1830]">
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-[#DEDAF0] bg-white px-3 py-2.5 text-sm text-[#1B1830] placeholder:text-[#A6A2C2] focus:border-[#6D5EF0] focus:outline-none focus:ring-2 focus:ring-[#6D5EF0]/20"
                  />
                </div>

                <div>
                  <label htmlFor="reg-password" className="block text-sm font-medium text-[#1B1830]">
                    Password
                  </label>
                  <input
                    id="reg-password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-[#DEDAF0] bg-white px-3 py-2.5 text-sm text-[#1B1830] placeholder:text-[#A6A2C2] focus:border-[#6D5EF0] focus:outline-none focus:ring-2 focus:ring-[#6D5EF0]/20"
                  />
                </div>

                <div>
                  <label htmlFor="confirm" className="block text-sm font-medium text-[#1B1830]">
                    Confirm password
                  </label>
                  <input
                    id="confirm"
                    name="confirm"
                    type="password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-[#DEDAF0] bg-white px-3 py-2.5 text-sm text-[#1B1830] placeholder:text-[#A6A2C2] focus:border-[#6D5EF0] focus:outline-none focus:ring-2 focus:ring-[#6D5EF0]/20"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-gradient-to-r from-[#6D5EF0] to-[#4C3FD6] px-3 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Create account
                </button>
              </form>
            )}

            <div className="mt-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E5E2F3]" />
              <span className="font-body text-xs uppercase tracking-wide text-[#A6A2C2]">
                or continue with
              </span>
              <div className="h-px flex-1 bg-[#E5E2F3]" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              className="font-body mt-4 flex w-full items-center justify-center gap-2.5 rounded-lg border border-[#DEDAF0] bg-white px-3 py-2.5 text-sm font-medium text-[#1B1830] transition-colors hover:bg-[#F6F5FB]"
            >
              <GoogleMark />
              {mode === "login" ? "Sign in with Google" : "Sign up with Google"}
            </button>
          </div>

          <p className="font-body mt-6 text-center text-xs text-[#8B87A6]">
            By continuing you agree to our{" "}
            <a href="#terms" className="text-[#6D5EF0] hover:text-[#4C3FD6]">
              Terms
            </a>{" "}
            and{" "}
            <a href="#privacy" className="text-[#6D5EF0] hover:text-[#4C3FD6]">
              Privacy Policy
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}