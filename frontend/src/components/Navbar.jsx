import { useEffect, useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, History as HistoryIcon } from "lucide-react";
import Logo from "./Logo";
import { AuthContext } from "../contexts/AuthContext";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "About", href: "#about" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { token, userData, handleLogout } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const onSignOut = () => {
    handleLogout();
    setOpen(false);
    navigate("/");
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-colors ${
        scrolled
          ? "border-slate-200 bg-white/90 backdrop-blur"
          : "border-transparent bg-white"
      }`}
    >
      <nav className="container-x flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2" aria-label="MeetUp home">
          <Logo size={28} />
          <span className="text-base font-semibold tracking-tight text-slate-900">
            MeetUp
          </span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          <ul className="flex items-center gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-md px-3 py-2 text-sm text-slate-600 transition-colors hover:text-slate-900"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="ml-3 flex items-center gap-2">
            {token ? (
              <>
                <Link
                  to="/history"
                  className="btn-secondary !py-2 inline-flex items-center gap-1"
                >
                  <HistoryIcon size={14} /> History
                </Link>
                <Link to="/home" className="btn-primary !py-2">
                  {userData?.email ? "Dashboard" : "Start meeting"}
                </Link>
                <button
                  onClick={onSignOut}
                  className="btn-secondary !py-2 inline-flex items-center gap-1"
                  style={{ color: "#b91c1c", borderColor: "#fecaca" }}
                >
                  <LogOut size={14} /> Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/auth" className="btn-secondary !py-2">
                  Login
                </Link>
                <Link to="/auth" className="btn-primary !py-2">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-700 md:hidden"
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-slate-200 bg-white md:hidden">
          <div className="container-x flex flex-col gap-1 py-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                {link.label}
              </a>
            ))}
            {token ? (
              <>
                <Link
                  to="/history"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
                >
                  <HistoryIcon size={14} /> History
                </Link>
                <Link
                  to="/home"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  {userData?.email ? "Dashboard" : "Start meeting"}
                </Link>
                <button
                  onClick={onSignOut}
                  className="rounded-md px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 inline-flex items-center gap-2"
                >
                  <LogOut size={14} /> Sign out
                </button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/auth" className="btn-secondary !w-full">
                  Login
                </Link>
                <Link to="/auth" className="btn-primary !w-full">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
