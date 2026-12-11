export class AppError extends Error {
  constructor(statusCode, code, message, details = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function createErrorResponse(code, message, details = undefined) {
  const payload = {
    error: {
      code,
      message,
    },
  };
  if (details !== undefined) {
    payload.error.details = details;
  }
  return payload;
}

export function mapOpenRouterStatusToError(statusCode, rawMessage = '', modelId = '') {
  const lower = String(rawMessage || '').toLowerCase();

  if (
    statusCode === 401 ||
    lower.includes('invalid api key') ||
    lower.includes('no auth credentials') ||
    lower.includes('unauthorized')
  ) {
    return new AppError(
      401,
      'INVALID_API_KEY',
      'OpenRouter rejected the API key configured on the server. Please verify OPENROUTER_API_KEY.',
    );
  }

  if (statusCode === 402 || lower.includes('insufficient credits')) {
    return new AppError(
      402,
      'INSUFFICIENT_CREDITS',
      'Insufficient OpenRouter credits or quota exceeded. Please select a free model or check your OpenRouter account.',
    );
  }

  if (statusCode === 403 || lower.includes('forbidden') || lower.includes('restricted')) {
    return new AppError(
      403,
      'API_ACCESS_RESTRICTED',
      'Access to this OpenRouter resource or model is restricted.',
    );
  }

  if (
    statusCode === 404 ||
    lower.includes('no endpoints found') ||
    lower.includes('model not found') ||
    lower.includes('is not a valid model')
  ) {
    const modelLabel = modelId ? ` "${modelId}"` : '';
    return new AppError(
      404,
      'MODEL_UNAVAILABLE',
      `The requested model${modelLabel} is currently unavailable on OpenRouter. Please refresh the model list and choose another free model.`,
    );
  }

  if (
    statusCode === 429 ||
    lower.includes('rate limit') ||
    lower.includes('temporarily rate-limited')
  ) {
    return new AppError(
      429,
      'RATE_LIMIT_EXCEEDED',
      'OpenRouter rate limit exceeded for this model. Please wait a moment or switch to another free model.',
    );
  }

  if (statusCode === 400) {
    return new AppError(
      400,
      'INVALID_REQUEST',
      rawMessage || 'The request was rejected by the AI provider due to invalid parameters or context length.',
    );
  }

  if (statusCode >= 500) {
    return new AppError(
      502,
      'AI_PROVIDER_ERROR',
      rawMessage || `OpenRouter encountered an upstream provider error (HTTP ${statusCode}). Please try again.`,
    );
  }

  return new AppError(
    502,
    'AI_PROVIDER_ERROR',
    rawMessage || `Unexpected response from AI provider (HTTP ${statusCode}).`,
  );
}
