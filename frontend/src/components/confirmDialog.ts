import "./confirmDialog.css";
import { fadeOutDialog } from "./dialogMotion";

interface ConfirmOptions {
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** For actions that lose data. */
  danger?: boolean;
}

function button(label: string, className: string, value: string): HTMLButtonElement {
  const element = document.createElement("button");
  element.className = className;
  element.value = value;
  element.textContent = label;
  return element;
}

/**
 * A styled replacement for window.confirm. It lives directly under <body>, so
 * its keyboard and close events do not reach a React dialog underneath.
 */
export function confirmDialog({ message, confirmLabel, cancelLabel = "انصراف", danger }: ConfirmOptions) {
  return new Promise<boolean>((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "confirm-dialog";
    dialog.setAttribute("role", "alertdialog");

    const text = document.createElement("p");
    text.id = "confirm-message";
    text.textContent = message;
    dialog.setAttribute("aria-labelledby", text.id);

    const form = document.createElement("form");
    form.method = "dialog";
    const cancel = button(cancelLabel, "button", "cancel");
    // The safe choice has the focus, so a stray Enter loses nothing.
    cancel.autofocus = true;
    form.append(button(confirmLabel, `button ${danger ? "button-danger" : "button-primary"}`, "confirm"), cancel);
    dialog.append(text, form);

    // Buttons and Escape close with an animation instead of at once.
    async function finish(value: string) {
      if (dialog.inert) return;
      await fadeOutDialog(dialog);
      dialog.close(value);
    }
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void finish((event.submitter as HTMLButtonElement | null)?.value ?? "cancel");
    });
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      void finish("cancel");
    });

    // Leaving the page with the back button means "no".
    const dismiss = () => dialog.close("cancel");
    window.addEventListener("popstate", dismiss);
    dialog.addEventListener("close", () => {
      window.removeEventListener("popstate", dismiss);
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    });

    document.body.append(dialog);
    dialog.showModal();
  });
}
