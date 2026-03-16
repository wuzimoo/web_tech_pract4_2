export default function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const statusCode = err.statusCode ?? 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) {
    console.error(err);
  }

  const message =
    statusCode >= 500
      ? isProd
        ? 'Internal Server Error'
        : err.message || 'Internal Server Error'
      : err.message || 'Bad Request';

  return res.status(statusCode).json({ error: message });
}
