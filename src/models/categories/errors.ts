import { ConflictError } from "@/core/errors";

export class CategorySelectionChangedError extends ConflictError {
  static readonly code = "CATEGORY_SELECTION_CHANGED";

  constructor() {
    super("Una o más categorías de la selección ya no están disponibles.", CategorySelectionChangedError.code);
  }
}
