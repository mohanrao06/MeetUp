import { UserPlus, Video, Users } from "lucide-react";

const steps = [
  {
    icon: UserPlus,
    title: "Create an account",
    description:
      "Sign up with email, Google, or SSO. No credit card required to get started.",
  },
  {
    icon: Video,
    title: "Start or join a meeting",
    description:
      "Click one button to launch a new meeting or paste a room code to join.",
  },
  {
    icon: Users,
    title: "Collaborate instantly",
    description:
      "Share screens, send messages, and work together in real time.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-t border-slate-200 py-20 md:py-28"
    >
      <div className="container-x">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Up and running in three steps
          </h2>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            From sign-up to your first call in under a minute.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-slate-400">
                    0{idx + 1}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-900 text-white">
                    <Icon size={16} />
                  </div>
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
