import { useContext, useEffect, useState } from "react";

import { Copy, Video } from "lucide-react";
import Navbar from "../components/Navbar";
import { AuthContext } from "../contexts/AuthContext";
import { getMeetingHistory, endMeeting } from "../services/meetingApi";
export function Meetings({ recent = false }) {
  const { token } = useContext(AuthContext);
  const [list, setList] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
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
    const refresh = () =>
      getMeetingHistory(token)
        .then((rows) => {
          if (active) setList(rows);
        })
        .catch(() => {});
    window.addEventListener("focus", refresh);
    const timer = setInterval(refresh, 30000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      active = false;
    };
  }, [token]);
  const rows = (list || [])
    .filter((m) => filter === "All" || (filter === "Open" ? m.open : !m.open))
    .filter((m) =>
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
            <a href="/history">View all</a>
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
      {!recent && (
        <div className="filters">
          {["All", "Open", "Ended"].map((label) => (
            <button
              key={label}
              aria-pressed={filter === label}
              onClick={() => setFilter(label)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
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
                <b>{m.meeting_title}</b>{" "}
                <span className={m.open ? "statusOpen" : "statusEnded"}>
                  {m.open ? "Open" : "Ended"}
                </span>
                <p>Hosted by {m.created_by_name}</p>
                <p>
                  {new Date(m.last_joined_at || m.created_at).toLocaleString()}
                </p>
              </div>
              {m.open ? (
                <>
                  {m.host && !recent && (
                    <button
                      className="soft"
                      onClick={async () => {
                        if (
                          !confirm(
                            "End this meeting for everyone? This link will stop working.",
                          )
                        )
                          return;
                        try {
                          await endMeeting(token, code);
                          setList((old) =>
                            old.map((row) =>
                              row.meeting_code === code
                                ? { ...row, open: false }
                                : row,
                            ),
                          );
                        } catch {
                          setNotice(
                            "Could not end the meeting. Refresh and try again.",
                          );
                        }
                      }}
                    >
                      End
                    </button>
                  )}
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
                  <a className="btn" href={"/" + code}>
                    Rejoin
                  </a>
                </>
              ) : (
                <a href={"/home?title=" + encodeURIComponent(m.meeting_title)}>
                  Start new
                </a>
              )}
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
