import { ConflictError } from "@/core/errors";

export class CustomFieldDefinitionsChangedError extends ConflictError {
  static readonly code = "CUSTOM_FIELD_DEFINITIONS_CHANGED";

  constructor() {
    super("Uno o más campos personalizados ya no están disponibles. Revisa el borrador.", CustomFieldDefinitionsChangedError.code);
  }
}

export function getCustomFieldDefinitionsChangedError(error: unknown) {
  if (typeof error !== "object" || !error || !("value" in error)) return;
  const detail = error.value;
  if (typeof detail === "object" && detail && "code" in detail &&
    detail.code === CustomFieldDefinitionsChangedError.code) {
    return new CustomFieldDefinitionsChangedError();
  }
}
