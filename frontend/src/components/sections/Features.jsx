import { Video, MessageSquare, MonitorUp, Shield, Zap, Globe2 } from "lucide-react";

const features = [
  {
    icon: Video,
    title: "HD video calls",
    description:
      "Crystal-clear 1080p video with adaptive bitrate that holds up on slow networks.",
  },
  {
    icon: MessageSquare,
    title: "Real-time chat",
    description:
      "Send messages, files, and reactions during a call without breaking flow.",
  },
  {
    icon: MonitorUp,
    title: "Screen sharing",
    description:
      "Share your screen, a window, or a single tab in one click with audio.",
  },
  {
    icon: Shield,
    title: "Secure meetings",
    description:
      "End-to-end encryption, waiting rooms, and granular access controls.",
  },
  {
    icon: Zap,
    title: "Fast performance",
    description:
      "Sub-100ms latency on a global edge network, so conversations feel natural.",
  },
  {
    icon: Globe2,
    title: "Cross platform",
    description:
      "Works on macOS, Windows, Linux, iOS, and Android — no install required.",
  },
];

export default function Features() {
  return (
    <section id="features" className="border-t border-slate-200 py-20 md:py-28">
      <div className="container-x">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need to run better meetings
          </h2>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            Tools that work the way your team already does.
          </p>
        </div>

        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group bg-white p-6 transition-colors hover:bg-slate-50"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-700">
                  <Icon size={18} strokeWidth={2} />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
