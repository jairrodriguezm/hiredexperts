/**
 * Custom error for expected HTTP failures (validation, auth, not found, etc.).
 * Anything else falls through as a 500 in the error middleware.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function errorHandler(err, req, res, _next) {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] ${req.method} ${req.originalUrl} ->`, err);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err?.code === '23505') {
    return res.status(409).json({ error: 'Email is already registered.' });
  }

  if (err?.code === 'ECONNREFUSED') {
    return res.status(503).json({ error: 'Database connection unavailable.' });
  }

  return res.status(500).json({ error: 'Internal server error.' });
}
