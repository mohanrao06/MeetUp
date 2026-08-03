import { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import Logo from "../components/Logo";

export default function History() {
  const { getHistoryOfUser, token, userData, handleLogout } =
    useContext(AuthContext);
  const navigate = useNavigate();
  // Skip the loading state entirely when we already know the response shape.
  const [meetings, setMeetings] = useState(null);

  useEffect(() => {
    // Without a token there is no history to fetch — bounce to /auth.
    if (!token) {
      navigate("/auth");
      return;
    }

    let cancelled = false;
    getHistoryOfUser()
      .then((data) => {
        if (!cancelled) {
          setMeetings(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error(err);
          setMeetings([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [getHistoryOfUser, token, navigate]);

  const loading = meetings === null;

  return (
    <div className="historyPage">
      <style>{`
        .historyPage * { box-sizing: border-box; }
        .historyPage {
          min-height: 100vh;
          background:
            radial-gradient(circle at top left, rgba(59, 143, 224, 0.14), transparent 28%),
            linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%);
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          color: #0f172a;
        }
        .historyNav {
          background: rgba(255, 255, 255, 0.82);
          backdrop-filter: blur(16px);
          border-bottom: 1px solid rgba(148, 163, 184, 0.22);
          padding: 14px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: sticky;
          top: 0;
          z-index: 15;
        }
        .historyNav .brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #0f172a;
        }
        .historyNav .brand span {
          font-weight: 600;
          font-size: 16px;
        }
        .historyNav .actions {
          display: flex;
          gap: 10px;
          align-items: center;
          flex-wrap: wrap;
        }
        .historyNav button, .historyNav a {
          border: 1px solid rgba(148, 163, 184, 0.28);
          background: rgba(255, 255, 255, 0.9);
          color: #0f172a;
          padding: 9px 14px;
          border-radius: 12px;
          font-size: 14px;
          cursor: pointer;
          text-decoration: none;
        }
        .historyNav .signout {
          color: #b91c1c;
          border-color: #fecaca;
        }
        .historyMain {
          max-width: 1180px;
          margin: 0 auto;
          padding: 32px 24px 56px;
        }
        .historyMain h1 {
          font-size: clamp(26px, 4vw, 40px);
          font-weight: 800;
          letter-spacing: -0.04em;
          margin-bottom: 10px;
        }
        .historyMain p.subtitle {
          color: #6b7280;
          margin-bottom: 28px;
          max-width: 56ch;
        }
        .historyList {
          display: grid;
          gap: 16px;
        }
        .historyCard {
          background: rgba(255, 255, 255, 0.9);
          border: 1px solid rgba(148, 163, 184, 0.22);
          border-radius: 24px;
          padding: 18px;
          display: grid;
          grid-template-columns: 1.5fr 0.9fr auto;
          align-items: center;
          gap: 16px;
          box-shadow: 0 16px 40px rgba(15, 23, 42, 0.06);
        }
        .historyCard .title {
          font-size: 18px;
          font-weight: 700;
          letter-spacing: -0.03em;
          margin-bottom: 8px;
        }
        .historyCard .code {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 13px;
          color: #2563eb;
          background: rgba(59, 143, 224, 0.08);
          border: 1px solid rgba(59, 143, 224, 0.14);
          padding: 6px 10px;
          border-radius: 999px;
          display: inline-flex;
        }
        .historyCard .metaRow {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
        }
        .historyCard .pill {
          border-radius: 999px;
          padding: 6px 10px;
          font-size: 12px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          color: #475569;
        }
        .historyCard .date {
          color: #64748b;
          font-size: 13px;
          margin-top: 10px;
        }
        .historyCard a.join {
          background: linear-gradient(135deg, #3b8fe0 0%, #2563eb 100%);
          color: #ffffff;
          text-decoration: none;
          padding: 10px 16px;
          border-radius: 14px;
          font-size: 14px;
          font-weight: 600;
          box-shadow: 0 14px 24px rgba(59, 143, 224, 0.2);
          display: inline-flex;
          justify-content: center;
        }
        .historyCard a.join:hover { opacity: 0.95; }
        .historyEmpty {
          background: rgba(255, 255, 255, 0.88);
          border: 1px dashed #cbd5e1;
          border-radius: 24px;
          padding: 44px;
          text-align: center;
          color: #6b7280;
        }
        .historyLoading {
          text-align: center;
          color: #6b7280;
          padding: 40px;
        }
        @media (max-width: 900px) {
          .historyCard {
            grid-template-columns: 1fr;
          }
          .historyCard a.join {
            width: 100%;
          }
        }
      `}</style>

      <nav className="historyNav">
        <Link to="/" className="brand">
          <Logo size={28} />
          <span>MeetUp</span>
        </Link>
        <div className="actions">
          {userData?.email && <span>{userData.email}</span>}
          <Link to="/home">New meeting</Link>
          <button className="signout" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </nav>

      <main className="historyMain">
        <h1>Your meeting history</h1>
        <p className="subtitle">
          Your recent meeting history appears here. No join action is needed.
        </p>

        {loading ? (
          <div className="historyLoading">Loading…</div>
        ) : meetings.length === 0 ? (
          <div className="historyEmpty">
            <p>You haven't joined any meetings yet.</p>
            <Link to="/home" style={{ color: "#3b8fe0" }}>
              Start your first meeting
            </Link>
          </div>
        ) : (
          <div className="historyList">
            {meetings.map((m, idx) => {
              const code = m.meeting_code ?? m.code ?? m.url ?? `meeting-${idx}`;
              const title = m.meeting_title ?? m.title ?? "Untitled meeting";
              const createdBy = m.created_by_name ?? m.created_by_email ?? userData?.email ?? "Unknown";
              const attendees = m.attendees_count ?? m.members_count ?? 0;
              const activeMembers = m.active_members ?? 0;
              const date = m.created_at
                ? new Date(m.created_at).toLocaleString()
                : "";
              return (
                <div className="historyCard" key={`${code}-${idx}`}>
                  <div>
                    <div className="title">{title}</div>
                    <div className="code">Room {code}</div>
                    <div className="metaRow">
                      <span className="pill">Created by {createdBy}</span>
                      <span className="pill">Members joined {attendees}</span>
                      <span className="pill">Live now {activeMembers}</span>
                    </div>
                    {date && <div className="date">{date}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
