import { useState } from "react";
import { Camera, Mic, Smile, Settings } from "lucide-react";
import Navbar from "../components/Navbar";
import { preferences } from "../services/preferences";
export default function SettingsPage() {
  const [prefs, set] = useState(preferences);
  const [notice, notify] = useState("");
  function toggle(key) {
    const next = { ...prefs, [key]: !prefs[key] };
    try {
      localStorage.setItem("meetup.preferences", JSON.stringify(next));
      set(next);
      notify("Saved on this device.");
    } catch {
      notify("This browser blocked saving your preferences.");
    }
  }
  return (
    <>
      <Navbar />
      <main className="preferences">
        <span className="eyebrow">
          <Settings size={16} /> Device preferences
        </span>
        <h1>Meeting settings</h1>
        <p>Choose how you enter a call on this browser.</p>
        <section className="card">
          {[
            [
              Camera,
              "camera",
              "Camera on",
              "Show your video when you enter the lobby.",
            ],
            [
              Mic,
              "mic",
              "Microphone on",
              "Start with your microphone unmuted.",
            ],
            [
              Smile,
              "reactions",
              "Show reactions",
              "See emoji from people in your meeting.",
            ],
          ].map(([Icon, key, title, desc]) => (
            <article key={key}>
              <i>
                <Icon size={19} />
              </i>
              <div>
                <b>{title}</b>
                <p>{desc}</p>
              </div>
              <button
                role="switch"
                aria-label={title}
                aria-checked={prefs[key]}
                onClick={() => toggle(key)}
              >
                <span />
              </button>
            </article>
          ))}
        </section>
        <p role="status">{notice}</p>
        <a href="/home">← Back to Home</a>
      </main>
    </>
  );
}
