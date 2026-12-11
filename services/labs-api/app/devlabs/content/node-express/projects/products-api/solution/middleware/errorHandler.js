class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

function errorHandler(err, req, res, next) {
  const status = err.statusCode || 500;
  res.status(status).json({ error: status >= 500 ? "Internal server error" : err.message });
}

module.exports = { AppError, errorHandler };
