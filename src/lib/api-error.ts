export function getApiErrorMessage(value: unknown, fallback: string): string {
  if (typeof value !== "object" || value === null) return fallback;

  const error = "value" in value ? value.value : value;
  if (typeof error !== "object" || error === null || !("message" in error))
    return fallback;

  return typeof error.message === "string" ? error.message : fallback;
}
