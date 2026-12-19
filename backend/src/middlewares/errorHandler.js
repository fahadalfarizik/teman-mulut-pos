const notFound = (req, res, next) => {
  const err = new Error(`Route ${req.originalUrl} tidak ditemukan`);
  err.statusCode = 404;
  next(err);
};

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  if (statusCode === 500) console.error(err);
  res.status(statusCode).json({
    status: 'error',
    message: statusCode === 500 ? 'Terjadi kesalahan pada server' : err.message,
    ...(err.details && { details: err.details }),
  });
};

module.exports = { notFound, errorHandler };