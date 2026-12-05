import type { Session } from "@/core/session";

export const WORKSPACE_HEADER = "x-inventra-workspace";
export const WORKSPACE_CHANGED = "WORKSPACE_CHANGED";
export const SESSION_CHANGE_EVENT = "inventra-session-change";
export const WORKSPACE_CHANGED_MESSAGE =
  "La sesión cambió. Actualiza esta pestaña para continuar.";

export function workspaceSessionKey(session: Session | null) {
  if (!session?.companyId || !session.role) return undefined;
  return `${session.userId}:${session.companyId}:${session.role}`;
}

export function readWorkspaceSessionKey() {
  if (typeof document === "undefined") return undefined;
  return document.querySelector<HTMLElement>("[data-workspace-session]")
    ?.dataset.workspaceSession;
}

export function announceSessionChange() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(SESSION_CHANGE_EVENT);
  channel.postMessage(null);
  channel.close();
}

export const workspaceFetch: typeof fetch = async (input, init) => {
  const expected = readWorkspaceSessionKey();
  if (!expected) return fetch(input, init);

  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined)
  );
  headers.set(WORKSPACE_HEADER, expected);
  const response = await fetch(input, { ...init, headers });
  if (
    response.status === 409 &&
    response.headers.get(WORKSPACE_HEADER) === WORKSPACE_CHANGED
  ) {
    window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
  }
  return response;
};
