export default function Logo({ size = 28 }) {
  return (
    <div
      className="inline-flex items-center justify-center rounded-md bg-slate-900 text-white"
      style={{ width: size, height: size }}
      aria-label="MeetUp"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ width: size * 0.6, height: size * 0.6 }}
      >
        <path
          d="M3 7.5C3 6.12 4.12 5 5.5 5h7C13.88 5 15 6.12 15 7.5v9c0 1.38-1.12 2.5-2.5 2.5h-7C4.12 19 3 17.88 3 16.5v-9z"
          fill="currentColor"
        />
        <path
          d="M16 9.5l4.2-2.4c.5-.3 1.1.1 1.1.6v8.6c0 .5-.6.9-1.1.6L16 14.5v-5z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}
