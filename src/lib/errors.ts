export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class InsufficientStockError extends ApiError {
  constructor() {
    super("Insufficient stock for this reservation", 409);
    this.name = "InsufficientStockError";
  }
}

export class ReservationExpiredError extends ApiError {
  constructor() {
    super("Reservation has expired", 410);
    this.name = "ReservationExpiredError";
  }
}

export class ReservationConflictError extends ApiError {
  constructor(message: string) {
    super(message, 409);
    this.name = "ReservationConflictError";
  }
}

export class NotFoundError extends ApiError {
  constructor(resource = "Resource") {
    super(`${resource} not found`, 404);
    this.name = "NotFoundError";
  }
}
