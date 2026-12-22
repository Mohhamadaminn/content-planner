import type { Pillar } from "../api/types";
import { pillarChipProps } from "../dashboard/PillarChip";
import type { Resource } from "../dashboard/useResource";

export function FilterBar({
  pillars,
  selected,
  onSelect,
  onRetry,
}: {
  pillars: Resource<Pillar[]>;
  selected: number | null;
  onSelect: (pillarId: number | null) => void;
  onRetry: () => void;
}) {
  return (
    <div className="filter-bar" role="group" aria-label="فیلتر دسته‌بندی">
      <span className="filter-label">دسته‌بندی:</span>
      <button
        type="button"
        className="filter-chip filter-chip-all"
        aria-pressed={selected === null}
        onClick={() => onSelect(null)}
      >
        همه
      </button>
      {pillars.status === "ready" &&
        pillars.data.map((pillar) => {
          const { className, style } = pillarChipProps(pillar.id, pillar.color);
          return (
            <button
              key={pillar.id}
              type="button"
              className={`filter-chip ${className}`}
              style={style}
              aria-pressed={selected === pillar.id}
              onClick={() => onSelect(selected === pillar.id ? null : pillar.id)}
            >
              {pillar.title}
            </button>
          );
        })}
      {pillars.status === "error" && (
        <button type="button" className="link-button" onClick={onRetry}>
          دسته‌بندی‌ها بارگذاری نشد. تلاش دوباره
        </button>
      )}
    </div>
  );
}
