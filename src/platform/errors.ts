export class ForbiddenError extends Error {
  readonly status = 403;
}

export class UnauthenticatedError extends Error {
  readonly status = 401;
}

export class NotFoundError extends Error {
  readonly status = 404;
}

export class RuleViolationError extends Error {
  readonly status = 422;
}
