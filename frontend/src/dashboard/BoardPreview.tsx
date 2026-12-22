import { Link } from "react-router";
import type { BoardResponse, ContentCard, ContentStatus } from "../api/types";
import { formatNumber } from "../lib/format";
import { statusLabel } from "../lib/labels";
import { PillarChip } from "./PillarChip";
import { SectionError, SectionLoading } from "./SectionState";
import type { Resource } from "./useResource";

const PREVIEW_STATUSES: ContentStatus[] = ["Scripting", "Production", "Editing"];
const PREVIEW_LIMIT = 2;

function columnCards(board: BoardResponse, status: ContentStatus): ContentCard[] {
  return board.columns.find((column) => column.status === status)?.contents ?? [];
}

function PreviewColumns({ board }: { board: BoardResponse }) {
  const columns = PREVIEW_STATUSES.map((status) => ({ status, cards: columnCards(board, status) }));

  if (columns.every((column) => column.cards.length === 0)) {
    return <p className="section-state">هنوز محتوایی در مرحله‌ی سناریو، تولید یا تدوین نیست.</p>;
  }

  return (
    <div className="preview-columns">
      {columns.map(({ status, cards }) => (
        <div key={status} className="preview-column">
          <div className={`preview-column-head bg-${status.toLowerCase()}`}>
            <span>{statusLabel(status)}</span>
            <span>{formatNumber(cards.length)}</span>
          </div>
          {cards.slice(0, PREVIEW_LIMIT).map((card) => (
            <article key={card.id} className="preview-card">
              <h3>{card.title}</h3>
              <PillarChip
                id={card.content_pillar_detail.id}
                title={card.content_pillar_detail.title}
                color={card.content_pillar_detail.color}
              />
            </article>
          ))}
        </div>
      ))}
    </div>
  );
}

export function BoardPreview({ board, onRetry }: { board: Resource<BoardResponse>; onRetry: () => void }) {
  return (
    <section className="panel" aria-labelledby="board-preview-title">
      <div className="panel-header">
        <h2 id="board-preview-title">برد تولید</h2>
        <Link to="/board" className="panel-link">
          مشاهده‌ی کامل
        </Link>
      </div>
      {board.status === "loading" && <SectionLoading />}
      {board.status === "error" && <SectionError onRetry={onRetry} />}
      {board.status === "ready" && <PreviewColumns board={board.data} />}
    </section>
  );
}
