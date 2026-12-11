import { rateLimit } from 'express-rate-limit';
import { createErrorResponse } from '../utils/errors.js';

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json(
        createErrorResponse(
          'RATE_LIMIT_EXCEEDED',
          'Too many API requests. Please wait a minute before trying again.',
        ),
      );
  },
});

export const modelsRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json(
        createErrorResponse(
          'RATE_LIMIT_EXCEEDED',
          'Too many model discovery requests. Please wait a moment and try again.',
        ),
      );
  },
});

export const chatRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res
      .status(429)
      .json(
        createErrorResponse(
          'RATE_LIMIT_EXCEEDED',
          'Too many chat requests. Please wait a moment before sending another message.',
        ),
      );
  },
});
