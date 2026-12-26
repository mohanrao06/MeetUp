import Navbar from "../components/Navbar";
import Join from "../components/Join";

import {
  MonitorUp,
  Mic,
  Video,
  PhoneOff,
  MessageCircle,
  History,
} from "lucide-react";
function Portrait({ index }) {
  const skin = ["#aa563d", "#ffd1a1", "#663a30", "#ed9676"][index];
  const hair = ["#291a32", "#d15f37", "#201f33", "#372239"][index];
  return (
    <svg viewBox="0 0 200 155" aria-hidden="true">
      <path
        fill={hair}
        d={
          [
            "M49 139Q13 100 48 75Q23 21 82 21Q131 -6 147 50Q187 83 145 135Z",
            "M62 76Q32 33 72 30Q99 -1 155 31L135 85Z",
            "M58 75Q35 30 62 31Q63 8 86 18Q102 0 121 20Q159 11 144 72Z",
            "M49 130Q41 6 106 19Q158 17 155 135Z",
          ][index]
        }
      />
      <path
        fill={["#ffb336", "#4457b8", "#f8f0dc", "#1b726b"][index]}
        d="M25 160Q30 110 100 110Q170 110 175 160"
      />
      <rect x="86" y="85" width="28" height="43" rx="14" fill={skin} />
      <g fill={skin}>
        <circle cx="66" cy="77" r="9" />
        <circle cx="134" cy="77" r="9" />
        <rect x="66" y="33" width="68" height="80" rx="33" />
      </g>
      <path
        fill={hair}
        d={
          index % 2
            ? "M62 70Q55 23 103 25Q144 22 138 68L113 42Q102 58 62 70"
            : "M61 64Q48 22 99 24Q151 17 137 64L126 45Q91 57 75 45Z"
        }
      />
      <g fill="#221c2c">
        <circle cx="86" cy="74" r="3" />
        <circle cx="114" cy="74" r="3" />
      </g>
      <path fill="white" d="M90 89Q100 92 110 89Q101 105 90 89" />
      {(index === 1 || index === 2) && (
        <g stroke="#232338" strokeWidth="3" fill="none">
          <circle cx="85" cy="74" r="12" />
          <circle cx="115" cy="74" r="12" />
          <path d="M97 74H103" />
        </g>
      )}
    </svg>
  );
}
export default function Landing() {
  return (
    <>
      <Navbar />
      <main>
        <div className="hero">
          <div>
            <span className="eyebrow">Video meetings</span>
            <h1>
              Connect.
              <br />
              Collaborate.
              <br />
              <em>Meet anywhere.</em>
            </h1>
            <p>
              MeetUp lets you host secure, high-quality video meetings with
              screen sharing, real-time chat, and seamless collaboration — all
              from your browser.
            </p>
            <a className="btn" href="/auth?new">
              <Video size={20} />
              Start meeting
            </a>
            <h3>Join meeting</h3>
            <Join />
          </div>
          <div
            className="preview"
            aria-label="Illustration of a team video call"
          >
            <div className="row">
              <b>Design catch-up</b>
              <span>● &nbsp; Live</span>
            </div>
            <div className="faces">
              {["Maya", "Alex", "Noah", "You"].map((name, index) => (
                <div key={name}>
                  <Portrait index={index} />
                  <span>{name}</span>
                </div>
              ))}
            </div>
            <div className="demoReaction" aria-hidden="true">
              👏
            </div>
            <div className="controls">
              <Mic />
              <Video />
              <MonitorUp />
              <PhoneOff />
            </div>
          </div>
        </div>
        <div className="highlights">
          {[
            [MonitorUp, "Screen sharing", "Walk through a demo or a document."],
            [
              MessageCircle,
              "Real-time chat",
              "Send notes, links and emoji reactions during the call.",
            ],
            [History, "Meeting history", "Sign in to find your recent rooms."],
          ].map(([Icon, title, copy]) => (
            <section key={title}>
              <Icon />
              <h2>{title}</h2>
              <p>{copy}</p>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
