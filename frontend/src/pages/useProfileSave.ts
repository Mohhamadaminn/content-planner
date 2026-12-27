import { useRef, useState } from "react";
import type { api } from "../api/client";
import { describeError } from "../api/errors";
import { useAuth } from "../auth/useAuth";
import { showToast } from "../components/toast";

type Changes = Parameters<typeof api.updateProfile>[0];

export function useProfileSave() {
  const { updateProfile } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false); // blocks a double submit before the re-render

  async function save(changes: Changes) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await updateProfile(changes);
      showToast("تغییرات ذخیره شد");
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return { save, error, busy };
}
