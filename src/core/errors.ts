export class ServiceError extends Error {}

export class ConflictError extends ServiceError {}

export class RateLimitError extends ServiceError {
  constructor(readonly retryAfterSeconds: number) {
    super("Demasiados intentos. Inténtalo más tarde.");
  }
}
