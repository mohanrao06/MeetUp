import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Video } from "lucide-react";
import Navbar from "../components/Navbar";
import { AuthContext } from "../contexts/AuthContext";
import { getMeetingHistory } from "../services/meetingApi";
export function Meetings({ recent = false }) {
  const { token } = useContext(AuthContext);
  const [list, setList] = useState(null);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    getMeetingHistory(token)
      .then((rows) => {
        if (active) setList(rows);
      })
      .catch(() => {
        if (active) setList(false);
      });
    return () => {
      active = false;
    };
  }, [token]);
  const rows = (list || []).filter((m) =>
    [m.meeting_title, m.meeting_code, m.created_by_name]
      .join(" ")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <section className="card">
      <div className="row">
        {recent ? (
          <>
            <h2>Recent meetings</h2>
            <Link to="/history">View all</Link>
          </>
        ) : (
          <input
            type="search"
            aria-label="Search meetings"
            placeholder="Search by name, code or host"
            onChange={(e) => setSearch(e.target.value)}
          />
        )}
      </div>
      <p role="status">{notice}</p>
      {list === null ? (
        <p>Loading meetings…</p>
      ) : list === false ? (
        <p>
          Unable to load history. <a href={location.pathname}>Retry</a>
        </p>
      ) : !rows.length ? (
        <p>
          {list.length
            ? "No matching meetings."
            : "Rooms you create or join will appear here."}
        </p>
      ) : (
        rows.slice(0, recent ? 3 : undefined).map((m) => {
          const code = m.meeting_code;
          const link = location.origin + "/" + code;
          return (
            <article key={code}>
              <i>
                <Video size={19} />
              </i>
              <div>
                <b>{m.meeting_title}</b>
                <p>
                  {code} · Hosted by {m.created_by_name}
                </p>
                <p>
                  {new Date(m.last_joined_at || m.created_at).toLocaleString()}
                </p>
              </div>
              <button
                className="soft"
                aria-label={"Copy link for " + m.meeting_title}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    setNotice("Copied link for " + m.meeting_title);
                  } catch {
                    setNotice(link);
                  }
                }}
              >
                <Copy size={17} />
              </button>
              <Link className="btn" to={"/" + code}>
                Rejoin
              </Link>
            </article>
          );
        })
      )}
    </section>
  );
}
export default function History() {
  return (
    <>
      <Navbar />
      <main>
        <h1>Meeting history</h1>
        <p>Your rooms, most recent first.</p>
        <Meetings />
      </main>
    </>
  );
}
