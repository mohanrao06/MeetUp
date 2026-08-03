import { motion } from "framer-motion";
import { ArrowRight, Video, UserPlus, Sparkles } from "lucide-react";

export default function CTA() {
  return (
    <section id="cta" className="relative py-20 md:py-28">
      <div className="container-x">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative overflow-hidden rounded-3xl border border-white/10 px-6 py-14 text-center shadow-lg sm:px-10 md:py-20"
          style={{
            background: "linear-gradient(135deg, var(--primary), rgba(255,122,89,0.95))",
          }}
        >
          {/* Subtle decorative shapes */}
          <div
            aria-hidden
            className="pointer-events-none absolute -left-20 -top-16 h-56 w-56 rounded-full bg-white/6 blur-2xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -bottom-16 h-64 w-64 rounded-full bg-white/6 blur-2xl"
          />

          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
              <Sparkles size={12} />
              Free for teams up to 10
            </div>

            <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl md:text-5xl">
              Ready to start your{" "}
              <span className="text-white/90">next meeting?</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-white/80 sm:text-lg">
              Join thousands of teams who use MeetUp to make every call count.
              No setup, no downloads — just better meetings.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a href="#register" className="btn-primary inline-flex items-center gap-2 sm:w-auto w-full">
                <UserPlus size={16} />
                Create Account
                <ArrowRight size={15} />
              </a>

              <a href="#join" className="btn-secondary inline-flex items-center gap-2 sm:w-auto w-full">
                <Video size={16} />
                Join Meeting
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
