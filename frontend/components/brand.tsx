import Link from "next/link";
export const repo = "https://github.com/S-Nitya/ManthanAI";
export function Brand() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2 font-bold tracking-[-.055em] text-[23px]"
    >
      <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden>
        <rect width="36" height="36" rx="11" fill="#292524" />
        {[13, 23, 17, 10].map((h, i) => (
          <rect
            key={i}
            x={7 + i * 6}
            y={29 - h}
            height={h}
            width="4.4"
            rx="2.2"
            fill={["#fde7be", "#f59e0b", "#fb923c", "#ea580c"][i]}
          />
        ))}
      </svg>
      <span>
        Manthan<span className="text-orange-600">AI</span>
      </span>
    </Link>
  );
}
