import { Illustration } from "../components/Illustration";

/** `illustrated` is for page-level states only; small panels stay text-only. */
export function SectionLoading({ illustrated = false }: { illustrated?: boolean }) {
  const message = (
    <p className="section-state" role="status">
      در حال بارگذاری…
    </p>
  );
  if (!illustrated) return message;
  return (
    <div className="art-state">
      <Illustration mood="working" />
      {message}
    </div>
  );
}

export function SectionError({ onRetry, illustrated = false }: { onRetry: () => void; illustrated?: boolean }) {
  const message = (
    <p className="section-state" role="alert">
      این بخش بارگذاری نشد.{" "}
      <button type="button" className="link-button" onClick={onRetry}>
        تلاش دوباره
      </button>
    </p>
  );
  if (!illustrated) return message;
  return (
    <div className="art-state">
      <Illustration mood="confused" />
      {message}
    </div>
  );
}
