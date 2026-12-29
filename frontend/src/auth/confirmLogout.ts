import { confirmDialog } from "../components/confirmDialog";

export async function confirmLogout(logout: () => Promise<void>): Promise<void> {
  if (await confirmDialog({ message: "از حساب خودت خارج می‌شی؟", confirmLabel: "خروج" })) await logout();
}
