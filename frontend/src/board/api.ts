import { api } from "../api/client";
import type { ContentStatus } from "../api/types";

/**
 * `position` is an index in the target column without the moved card. The
 * backend ignores it for Published, so it is not sent there.
 */
export function moveContent(id: number, status: ContentStatus, position: number): Promise<unknown> {
  const body = status === "Published" ? { status } : { status, position };
  return api.request(`/contents/${id}/move/`, { method: "POST", body });
}
