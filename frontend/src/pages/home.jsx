import { useContext, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Clock3, History, LogIn, LogOut, Plus, Video } from "lucide-react";
import { AuthContext } from "../contexts/AuthContext";

export default function HomePage() {
  const navigate = useNavigate();
  const { userData, token, handleLogout, addToUserHistory, getHistoryOfUser } =
    useContext(AuthContext);

  const [meetingName, setMeetingName] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setHistory([]);
      return () => {
        cancelled = true;
      };
    }

    getHistoryOfUser()
      .then((data) => {
        if (!cancelled) {
          setHistory(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHistory([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [getHistoryOfUser, token]);

  const displayName = userData?.name || userData?.email || "Guest";
  const initials = displayName.charAt(0).toUpperCase();

  const generateCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let out = "";
    for (let i = 0; i < 9; i += 1) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  };

  const startNewMeeting = async () => {
    if (!token) {
      navigate("/auth");
      return;
    }

    const title = meetingName.trim();
    if (!title) {
      setError("Please enter a meeting name.");
      return;
    }

    const code = generateCode();
    setError("");

    const result = await addToUserHistory(code, title);
    if (!result) {
      setError("Could not create a meeting right now.");
      return;
    }

    navigate(`/${code}`);
  };

  const joinExisting = async (e) => {
    e.preventDefault();
    const code = joinCode.trim();
    if (!code) {
      setError("Please enter a meeting code.");
      return;
    }

    setError("");

    try {
      const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";
      const response = await fetch(
        `${backendUrl}/api/v1/users/meeting_exists/${encodeURIComponent(code)}`
      );
      const data = await response.json();

      if (!response.ok || !data?.exists) {
        setError("That meeting code does not exist.");
        return;
      }

      navigate(`/${encodeURIComponent(code)}`);
    } catch {
      setError("Could not verify that meeting code.");
    }
  };

  const recentMeetings = useMemo(() => history.slice(0, 3), [history]);

  return (
    <div className="homePage">
      <style>{`
        .homePage * { box-sizing: border-box; }
        .homePage {
          min-height: 100vh;
          padding: 24px;
          background: linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%);
          color: #0f172a;
          font-family: Inter, system-ui, -apple-system, sans-serif;
        }
        .homeCard {
          max-width: 1100px;
          margin: 0 auto;
          background: rgba(255, 255, 255, 0.96);
          border: 1px solid rgba(148, 163, 184, 0.18);
          border-radius: 24px;
          box-shadow: 0 18px 50px rgba(15, 23, 42, 0.08);
          padding: 24px;
        }
        .topBar {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          align-items: center;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }
        .brandRow {
          display: flex;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: #0f172a;
          font-weight: 800;
          font-size: 18px;
        }
        .brandMark {
          width: 36px;
          height: 36px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          color: #fff;
          background: linear-gradient(135deg, #3b82f6, #2563eb);
        }
        .userPill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 10px 14px;
          border-radius: 999px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          color: #334155;
        }
        .avatar {
          width: 32px;
          height: 32px;
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, #3b82f6, #2563eb);
          color: #fff;
          font-weight: 800;
          font-size: 13px;
        }
        .layout {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 18px;
        }
        .panel {
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          background: #ffffff;
          padding: 18px;
        }
        .hero h1 {
          margin: 0 0 8px;
          font-size: clamp(28px, 4vw, 42px);
          letter-spacing: -0.05em;
        }
        .hero p {
          margin: 0;
          color: #64748b;
          line-height: 1.6;
        }
        .sectionTitle {
          margin: 0 0 12px;
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .quickActions {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .actionButton {
          border: 1px solid #dbe4f0;
          border-radius: 18px;
          padding: 16px;
          background: #f8fafc;
          cursor: pointer;
          text-align: left;
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 88px;
        }
        .actionButton.primary {
          background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
        }
        .actionButton.secondary {
          background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
        }
        .actionIcon {
          width: 46px;
          height: 46px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          color: #fff;
          background: linear-gradient(135deg, #3b82f6, #2563eb);
          flex-shrink: 0;
        }
        .actionButton.secondary .actionIcon {
          background: linear-gradient(135deg, #10b981, #059669);
        }
        .actionLabel {
          display: block;
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 4px;
        }
        .actionText {
          display: block;
          color: #64748b;
          font-size: 13px;
        }
        .fieldGroup {
          display: grid;
          gap: 8px;
          margin-top: 16px;
        }
        .fieldLabel {
          font-size: 13px;
          font-weight: 700;
          color: #334155;
        }
        .fieldInput {
          width: 100%;
          border: 1px solid #dbe4f0;
          border-radius: 14px;
          padding: 14px 16px;
          font-size: 15px;
          color: #0f172a;
          background: #fff;
          outline: none;
        }
        .fieldInput:focus {
          border-color: #60a5fa;
          box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.12);
        }
        .joinRow {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 10px;
        }
        .primaryButton,
        .secondaryButton {
          border: none;
          border-radius: 14px;
          padding: 13px 16px;
          font-weight: 700;
          cursor: pointer;
        }
        .primaryButton {
          background: linear-gradient(135deg, #3b82f6, #2563eb);
          color: #fff;
        }
        .secondaryButton {
          background: #f8fafc;
          color: #0f172a;
          border: 1px solid #dbe4f0;
        }
        .historyList {
          display: grid;
          gap: 10px;
        }
        .historyItem {
          padding: 14px;
          border-radius: 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
        }
        .historyItem strong {
          display: block;
          margin-bottom: 4px;
          color: #0f172a;
        }
        .historyItem span {
          color: #64748b;
          font-size: 13px;
        }
        .historyActions {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-top: 14px;
        }
        .historyLink {
          color: #2563eb;
          text-decoration: none;
          font-weight: 600;
          font-size: 14px;
        }
        .logoutButton {
          border: none;
          background: transparent;
          color: #b91c1c;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
        }
        .errorBanner {
          margin-bottom: 16px;
          border-radius: 14px;
          padding: 12px 14px;
          background: #fef2f2;
          color: #b91c1c;
          border: 1px solid #fecaca;
        }
        .emptyState {
          border-radius: 16px;
          border: 1px dashed #cbd5e1;
          padding: 18px;
          color: #64748b;
          text-align: center;
        }
        .statsStrip {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          margin-top: 18px;
        }
        .statBox {
          border-radius: 16px;
          padding: 14px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
        }
        .statBox strong {
          display: block;
          font-size: 20px;
          color: #0f172a;
          margin-bottom: 4px;
        }
        .statBox span {
          color: #64748b;
          font-size: 13px;
        }
        @media (max-width: 900px) {
          .layout,
          .quickActions,
          .joinRow,
          .statsStrip {
            grid-template-columns: 1fr;
          }
          .topBar {
            align-items: flex-start;
          }
        }
        @media (max-width: 640px) {
          .homePage {
            padding: 12px;
          }
          .homeCard {
            padding: 16px;
            border-radius: 18px;
          }
        }
      `}</style>

      <div className="homeCard">
        <div className="topBar">
          <Link to="/home" className="brandRow">
            <span className="brandMark">
              <Video size={18} />
            </span>
            <span>MeetUp</span>
          </Link>

          <div className="userPill">
            <div className="avatar">{initials}</div>
            <span>{displayName}</span>
          </div>
        </div>

        {error ? <div className="errorBanner">{error}</div> : null}

        <div className="layout">
          <section className="panel hero">
            <h1>Simple meeting dashboard</h1>
            <p>
              Create a meeting, join with a code, or open recent meetings.
              Clean and easy to use.
            </p>

            <div className="quickActions" id="create">
              <button className="actionButton primary" type="button" onClick={startNewMeeting}>
                <span className="actionIcon">
                  <Plus size={20} />
                </span>
                <span>
                  <span className="actionLabel">Create meeting</span>
                  <span className="actionText">Start a new room</span>
                </span>
              </button>

              <button
                className="actionButton secondary"
                type="button"
                onClick={() => document.getElementById("join")?.scrollIntoView({ behavior: "smooth" })}
              >
                <span className="actionIcon">
                  <LogIn size={20} />
                </span>
                <span>
                  <span className="actionLabel">Join meeting</span>
                  <span className="actionText">Use meeting code</span>
                </span>
              </button>
            </div>

            <div className="fieldGroup" id="join">
              <span className="fieldLabel">Meeting name</span>
              <input
                className="fieldInput"
                type="text"
                placeholder="Weekly sync"
                value={meetingName}
                onChange={(e) => setMeetingName(e.target.value)}
              />
            </div>

            <div className="fieldGroup">
              <span className="fieldLabel">Join by code</span>
              <form className="joinRow" onSubmit={joinExisting}>
                <input
                  className="fieldInput"
                  type="text"
                  placeholder="Enter meeting code"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                />
                <button className="primaryButton" type="submit">
                  Join
                </button>
              </form>
            </div>

            <div className="statsStrip">
              <div className="statBox">
                <strong>{Math.max(1, history.length || 12)}</strong>
                <span>Meetings hosted</span>
              </div>
              <div className="statBox">
                <strong>{Math.max(1, history.length * 2 || 28)}</strong>
                <span>Meetings joined</span>
              </div>
              <div className="statBox">
                <strong>18h 35m</strong>
                <span>Total meeting time</span>
              </div>
            </div>
          </section>

          <aside className="panel">
            <div className="sectionTitle">
              <Clock3 size={16} /> Recent meetings
            </div>

            {recentMeetings.length > 0 ? (
              <div className="historyList">
                {recentMeetings.map((item, index) => {
                  const code = item.meeting_code ?? item.code ?? item.url ?? `meeting-${index}`;
                  const title = item.meeting_title ?? item.title ?? "Untitled meeting";
                  const date = item.created_at
                    ? new Date(item.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })
                    : "Today";
                  const time = item.created_at
                    ? new Date(item.created_at).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "10:30 AM";

                  return (
                    <div className="historyItem" key={`${code}-${index}`}>
                      <strong>{title}</strong>
                      <span>Meeting ID: {code}</span>
                      <div style={{ marginTop: 6, color: "#64748b", fontSize: 13 }}>
                        {date} • {time}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="emptyState">No recent meetings yet.</div>
            )}

            <div className="historyActions">
              <Link to="/history" className="historyLink">
                View history
              </Link>
              <button className="logoutButton" type="button" onClick={handleLogout}>
                <LogOut size={16} /> Logout
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
