import { useState, useContext } from "react";

import { Video, Link2 } from "lucide-react";
import Navbar from "../components/Navbar";
import Join from "../components/Join";
import { AuthContext } from "../contexts/AuthContext";
import { createMeeting } from "../services/meetingApi";
import { Meetings } from "./history";
export default function Home() {
  const { user, token } = useContext(AuthContext);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function create(e) {
    e.preventDefault();

    setBusy(true);
    try {
      const code = await createMeeting(
        token,
        e.target.elements.title.value.trim() || "Quick meeting",
      );
      location.assign("/" + code);
    } catch {
      setError("Couldn’t create this meeting. Try again.");
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <main>
        <div className="welcome">
          <span className="eyebrow">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </span>
          <h1>Hello, {user?.name?.split(" ")[0]}</h1>
          <p>Start a new room or join an existing meeting.</p>
        </div>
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
                  defaultValue={
                    new URLSearchParams(location.search)
                      .get("title")
                      ?.slice(0, 100) || ""
                  }
                  maxLength={100}
                  placeholder="Meeting name"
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
