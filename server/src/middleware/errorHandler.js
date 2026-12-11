import { ZodError } from 'zod';
import { AppError, createErrorResponse } from '../utils/errors.js';

export function errorHandler(err, _req, res, _next) {
  if (res.headersSent) {
    if (!res.writableEnded) {
      res.end();
    }
    return;
  }

  if (err instanceof AppError) {
    res
      .status(err.statusCode)
      .json(createErrorResponse(err.code, err.message, err.details));
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    res
      .status(400)
      .json(
        createErrorResponse(
          'INVALID_REQUEST',
          details[0]?.message || 'Invalid request payload.',
          details,
        ),
      );
    return;
  }

  if (err instanceof SyntaxError && err.status === 400) {
    res
      .status(400)
      .json(
        createErrorResponse(
          'INVALID_JSON',
          'Malformed JSON in request body.',
        ),
      );
    return;
  }

  if (err && err.type === 'entity.too.large') {
    res
      .status(413)
      .json(
        createErrorResponse(
          'PAYLOAD_TOO_LARGE',
          'Request body exceeds the maximum allowed size.',
        ),
      );
    return;
  }

  console.error(
    '[Nexora Backend Error]',
    err instanceof Error ? err.message : 'Unexpected error',
  );

  res
    .status(500)
    .json(
      createErrorResponse(
        'INTERNAL_SERVER_ERROR',
        'An unexpected internal server error occurred. Please try again.',
      ),
    );
}
