import { useContext } from "react";
import { Video, LogOut, Settings } from "lucide-react";
import { AuthContext } from "../contexts/AuthContext";
export default function Navbar() {
  const { token, signOut, user } = useContext(AuthContext);
  return (
    <header>
      <nav>
        <a className="brand" href="/landing">
          <i>
            <Video size={22} />
          </i>
          MeetUp
        </a>
        {token ? (
          <>
            {["Home", "History", "Settings"].map((label) => {
              const href = "/" + label.toLowerCase();
              return (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className={location.pathname === href ? "active" : ""}
                >
                  {label === "Settings" ? <Settings size={21} /> : label}
                </a>
              );
            })}
            <button
              aria-label="Sign out"
              className="soft"
              title={user?.email}
              onClick={signOut}
            >
              <LogOut size={17} />
              Sign out
            </button>
          </>
        ) : (
          <>
            <a href="/auth">Login</a>
            <a className="btn" href="/auth?new">
              Register
            </a>
          </>
        )}
      </nav>
    </header>
  );
}
