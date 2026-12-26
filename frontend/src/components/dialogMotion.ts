const EXIT_MS = 150;

/**
 * Plays the exit animation of a modal dialog; the caller closes it afterwards.
 * The dialog becomes inert at once, so nothing can be clicked or submitted twice.
 */
export async function fadeOutDialog(dialog: HTMLDialogElement): Promise<void> {
  dialog.inert = true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const timing: KeyframeAnimationOptions = { duration: EXIT_MS, easing: "ease-in", fill: "forwards" };
  dialog.animate([{ opacity: 0, translate: "0 8px" }], timing);
  dialog.animate([{ opacity: 0 }], { ...timing, pseudoElement: "::backdrop" });
  // A timer, not animation.finished: it also ends when animations are paused.
  await new Promise((resolve) => setTimeout(resolve, EXIT_MS));
}
