export function notFound(req, res) {
  res.status(404).json({ error: "Endpoint not found." });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  console.error(err);
  res.status(err.status || 500).json({ error: err.expose ? err.message : "An unexpected server error occurred." });
}
