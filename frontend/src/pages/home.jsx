import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { Video, Link2 } from "lucide-react";
import Navbar from "../components/Navbar";
import Join from "../components/Join";
import { AuthContext } from "../contexts/AuthContext";
import { saveMeetingToHistory } from "../services/meetingApi";
import { Meetings } from "./history";
export default function Home() {
  const { user, token } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function create(e) {
    e.preventDefault();
    const code = crypto.randomUUID().slice(0, 18);
    setBusy(true);
    try {
      await saveMeetingToHistory(
        token,
        code,
        e.target.elements.title.value.trim() || "Quick meeting",
      );
      navigate("/" + code);
    } catch {
      setError("Couldn’t create this meeting. Try again.");
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <main>
        <h1>Hello, {user?.name?.split(" ")[0]}</h1>
        <p>Start a new room or join an existing meeting.</p>
        <div className="columns">
          <section className="card">
            <h2>
              <Video />
              New meeting
            </h2>
            <form onSubmit={create}>
              <div className="row">
                <input
                  aria-label="Meeting name"
                  name="title"
                  maxLength={100}
                  placeholder="Meeting name (optional)"
                />
                <button disabled={busy}>Create</button>
              </div>
              <small role="alert">{error}</small>
            </form>
          </section>
          <section className="card">
            <h2>
              <Link2 />
              Join meeting
            </h2>
            <Join />
          </section>
        </div>
        <Meetings recent />
      </main>
    </>
  );
}
