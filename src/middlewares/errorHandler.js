const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  if (err.isJoi) {
    return res.status(400).json({ error: err.details[0].message });
  }

  if (err.code === '23505') {
    return res.status(400).json({ error: 'Resource already exists' });
  }

  if (err.code === 11000) {
    return res.status(400).json({ error: 'Resource already exists' });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({ error: err.message || 'Request failed' });
  }

  res.status(500).json({ error: 'Internal Server Error' });
};

module.exports = errorHandler;
