import type { CSSProperties } from "react";

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
const FALLBACK_TONES = ["lavender", "peach", "sky", "mint", "butter", "pink"] as const;

/**
 * A pillar's own color is only used as a tint, so the text stays readable
 * whatever the user picked. Pillars without a color get a stable pastel.
 */
export function PillarChip({ id, title, color }: { id: number; title: string; color: string }) {
  const hasColor = HEX_COLOR.test(color);
  const style = hasColor ? ({ "--pillar-color": color } as CSSProperties) : undefined;
  const className = hasColor ? "chip chip-custom" : `chip chip-${FALLBACK_TONES[id % FALLBACK_TONES.length]}`;

  return (
    <span className={className} style={style}>
      {title}
    </span>
  );
}
