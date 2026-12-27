import "./closeButton.css";

export function CloseButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="close-button" aria-label="بستن" title="بستن" onClick={onClick} disabled={disabled}>
      <span aria-hidden="true">×</span>
    </button>
  );
}
