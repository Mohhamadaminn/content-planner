export function SectionLoading() {
  return (
    <p className="section-state" role="status">
      در حال بارگذاری…
    </p>
  );
}

export function SectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <p className="section-state" role="alert">
      این بخش بارگذاری نشد.{" "}
      <button type="button" className="link-button" onClick={onRetry}>
        تلاش دوباره
      </button>
    </p>
  );
}
