import { Link, NavLink } from "react-router-dom";
import { useContext } from "react";
import { Video, LogOut } from "lucide-react";
import { AuthContext } from "../contexts/AuthContext";
export default function Navbar() {
  const { token, signOut, user } = useContext(AuthContext);
  return (
    <header>
      <nav>
        <Link className="brand" to="/">
          <i>
            <Video size={22} />
          </i>
          MeetUp
        </Link>
        {token ? (
          <>
            <NavLink to="/">Home</NavLink>
            <NavLink to="/history">History</NavLink>
            <button className="soft" title={user?.email} onClick={signOut}>
              <LogOut size={17} />
              Sign out
            </button>
          </>
        ) : (
          <>
            <Link to="/auth">Login</Link>
            <Link className="btn" to="/auth?new">
              Register
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
