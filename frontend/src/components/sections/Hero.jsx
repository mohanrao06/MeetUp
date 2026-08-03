import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import mobileImg from "../../assets/mobile.png";

export default function Hero() {
  const navigate = useNavigate();

  const startMeeting = () => navigate("/home");
  const joinMeeting = () => {
    const code = window.prompt("Enter meeting code");
    if (code && code.trim()) {
      navigate(`/${encodeURIComponent(code.trim())}`);
    }
  };

  return (
    <section className="py-20 md:py-28">
      <div className="container-x grid items-center gap-16 lg:grid-cols-2 lg:gap-12">
        <div>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
            Connect. Collaborate. Meet anywhere.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            MeetUp lets you host secure, high-quality video meetings with screen
            sharing, real-time chat, and seamless collaboration — all from your
            browser.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={startMeeting}
              className="btn-primary group"
              type="button"
            >
              Start meeting
              <ArrowRight
                size={15}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </button>
            <button onClick={joinMeeting} className="btn-secondary" type="button">
              Join meeting
            </button>
          </div>
          <p className="mt-6 text-sm text-slate-500">
            Free for personal use · No credit card required
          </p>
        </div>

        <div className="hidden md:flex items-center justify-center">
          <img
            src={mobileImg}
            alt="Mobile mockup"
            className="w-[320px] sm:w-[360px] md:w-[420px] rounded-2xl shadow-lg"
          />
        </div>
      </div>
    </section>
  );
}
