import { clock } from "@/lib/format";
import type { Lecture, Moment } from "@/lib/types";

/** Small fixed offsets so a crowd of taps reads as a crowd, not one thick bar. */
const SPREAD = [0, 5, -6, 10, -11, 3, -3, 14, -15, 8, -9, 18, -19, 22];

type Props = {
  lecture: Lecture;
  moments: Moment[];
  now?: number;
  onBoard?: boolean;
  /** Hide what classmates marked. */
  onlyMine?: boolean;
  justLanded?: string;
};

export function LectureLine({ lecture, moments, now, onBoard, onlyMine, justLanded }: Props) {
  const length = lecture.end - lecture.start;
  const x = (t: number) => `${((t - lecture.start) / length) * 100}%`;
  const ticks = [lecture.start];
  for (let t = Math.ceil((lecture.start + 1) / 30) * 30; t < lecture.end; t += 30) ticks.push(t);
  ticks.push(lecture.end);

  return (
    <div aria-hidden className="select-none">
      <div className={`relative h-16 border-b-2 ${onBoard ? "border-board-line" : "border-ink"}`}>
        {now !== undefined && (
          <span className="absolute -bottom-0.5 left-0 h-0.5 bg-chalk-soft" style={{ width: x(now) }} />
        )}
        {moments.map((m) => {
          const others = onlyMine ? 0 : m.mine ? m.count - 1 : m.count;
          return (
            <span key={m.id} className="absolute bottom-0" style={{ left: x(m.at) }}>
              {Array.from({ length: Math.min(others, 13) }, (_, i) => (
                <i
                  key={i}
                  className={`absolute bottom-1 w-0.5 rounded-full ${onBoard ? "bg-chalk-soft" : "bg-ink-soft"}`}
                  style={{ left: SPREAD[i + 1] ?? 0, height: 20 + ((i * 7) % 16) }}
                />
              ))}
              {m.mine && (
                <i
                  className={`absolute bottom-0.5 -left-1 h-12 w-2 -skew-x-6 rounded-[2px] ${
                    m.status === "lost"
                      ? `bg-marker ${onBoard ? "" : "ring-1 ring-ink/70"}`
                      : "border border-dashed border-ink-soft"
                  } ${m.id === justLanded ? "land" : ""}`}
                />
              )}
            </span>
          );
        })}
      </div>
      <div className={`relative mt-2 h-5 text-sm ${onBoard ? "text-chalk-soft" : "text-ink-soft"}`}>
        {ticks.map((t) => (
          <span
            key={t}
            className="absolute"
            style={{ left: x(t), transform: `translateX(${t === lecture.start ? 0 : t === lecture.end ? -100 : -50}%)` }}
          >
            {clock(t)}
          </span>
        ))}
      </div>
    </div>
  );
}
