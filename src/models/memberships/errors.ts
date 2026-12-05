import { ConflictError } from "@/core/errors";

export class MembershipSelectionChangedError extends ConflictError {
  static readonly code = "MEMBERSHIP_SELECTION_CHANGED";

  constructor() {
    super("Una o más membresías de la selección ya no están disponibles.", MembershipSelectionChangedError.code);
  }
}
