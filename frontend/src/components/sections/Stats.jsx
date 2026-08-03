import { useEffect, useRef, useState } from "react";

const stats = [
  { value: 99.9, decimals: 1, suffix: "%", label: "Meeting reliability" },
  { value: 1080, decimals: 0, suffix: "p", label: "HD video" },
  { value: 100, decimals: 0, suffix: "ms", label: "Low latency" },
  { value: 24, decimals: 0, suffix: "/7", label: "Available" },
];

function Counter({ value, decimals = 0, duration = 1.4 }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          let start = null;
          const step = (ts) => {
            if (!start) start = ts;
            const p = Math.min((ts - start) / (duration * 1000), 1);
            const eased = 1 - Math.pow(1 - p, 3);
            setDisplay(value * eased);
            if (p < 1) requestAnimationFrame(step);
            else setDisplay(value);
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.5 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [value, duration]);

  return (
    <span ref={ref}>
      {display.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
    </span>
  );
}

export default function Stats() {
  return (
    <section id="about" className="border-t border-slate-200 py-20 md:py-28">
      <div className="container-x">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Built for teams that care about quality
          </h2>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            The numbers that matter, measured in production.
          </p>
        </div>

        <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-white p-6">
              <dt className="text-sm text-slate-500">{s.label}</dt>
              <dd className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                <Counter value={s.value} decimals={s.decimals} />
                <span className="text-slate-500">{s.suffix}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
