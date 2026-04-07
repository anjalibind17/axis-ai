module.exports = (err, _req, res, _next) => {
  console.error(err);

  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message: "Resume file is too large. Please upload a file under 5 MB.",
      });
    }

    return res.status(400).json({
      message: err.message || "File upload failed.",
    });
  }

  res.status(err.statusCode || 500).json({
    message: err.userMessage || err.message || 'Internal server error'
  });
};
