export type MemberFormSheetState = {
  open: boolean;
  memberId: string | null;
};

export function memberFormResetAction(
  previous: MemberFormSheetState,
  current: MemberFormSheetState
): "clear" | "load" | "none" {
  if (!current.open) return previous.open ? "clear" : "none";
  if (
    current.memberId &&
    (!previous.open || previous.memberId !== current.memberId)
  ) {
    return "load";
  }
  return "none";
}
