import { AppError } from '../utils/errors.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      const primaryMessage =
        issues[0]?.message || 'Request validation failed.';
      next(
        new AppError(
          400,
          'INVALID_REQUEST',
          primaryMessage,
          issues,
        ),
      );
      return;
    }

    req.validatedBody = parsed.data;
    next();
  };
}
