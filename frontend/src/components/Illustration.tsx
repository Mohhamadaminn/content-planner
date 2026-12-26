import "./illustration.css";

export type Mood = "working" | "thinking" | "confused" | "happy";

const INK = "var(--color-text)";
const SKIN = "#f2b98f";

function Person({ mood }: { mood: Mood }) {
  const woman = mood === "working" || mood === "thinking";
  const SHIRTS = { working: "scripting", thinking: "planning", confused: "production", happy: "ready" };
  const shirt = `var(--status-${SHIRTS[mood]})`;

  return (
    <g>
      {woman && <path d="M70 62c0-42 60-42 60 0v30H70z" fill={INK} />}
      <path d="M64 150c0-32 14-48 36-48s36 16 36 48z" fill={shirt} />
      <rect x="93" y="86" width="14" height="20" rx="7" fill={SKIN} />
      <circle cx="100" cy="68" r="23" fill={SKIN} />
      <path d="M77 66c-2-34 48-34 46 0-12-2-22-8-27-15-4 8-11 13-19 15z" fill={INK} />
      <g className="art-eyes" fill={INK}>
        <circle cx="92" cy="70" r="2.5" />
        <circle cx="108" cy="70" r="2.5" />
      </g>
      <path
        d={mood === "confused" ? "M93 81q4-3 7 0t7 0" : "M93 79q7 6 14 0"}
        fill="none"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </g>
  );
}

/** A decorative flat character. The text next to it carries the meaning. */
export function Illustration({ mood }: { mood: Mood }) {
  return (
    <svg className={`art art-${mood}`} viewBox="0 0 200 160" aria-hidden="true" focusable="false">
      <circle cx="100" cy="82" r="74" fill="var(--pastel-lavender)" />
      <Person mood={mood} />
      {mood === "working" && (
        <>
          <rect x="68" y="112" width="64" height="38" rx="5" fill="var(--color-surface-raised)" stroke={INK} strokeWidth="2.5" />
          <circle cx="100" cy="131" r="5" fill="var(--color-accent)" />
          <g fill={SKIN}>
            <circle className="art-hand" cx="65" cy="146" r="7" />
            <circle className="art-hand art-hand-late" cx="135" cy="146" r="7" />
          </g>
        </>
      )}
      {mood === "thinking" && (
        <g className="art-float">
          <circle cx="156" cy="42" r="17" fill="var(--color-accent)" />
          <path d="M150 58h12v9h-12z" fill={INK} />
          <path d="M156 16v-8M181 42h8M174 24l6-6" stroke="var(--color-accent)" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {mood === "confused" && (
        <text className="art-float" x="146" y="56" fontSize="44" fontWeight="700" fill={INK}>
          ?
        </text>
      )}
      {mood === "happy" && (
        <g className="art-float" strokeWidth="6" strokeLinecap="round">
          <path d="M42 46l8 8M38 92h9" stroke="var(--status-planning)" />
          <path d="M158 46l-8 8M162 92h-9" stroke="var(--color-accent)" />
          <path d="M100 14v8" stroke="var(--status-editing)" />
        </g>
      )}
      <path d="M26 150h148" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
