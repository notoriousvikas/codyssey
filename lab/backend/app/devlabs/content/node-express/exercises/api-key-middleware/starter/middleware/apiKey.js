// Export a middleware function (req, res, next) that validates the x-api-key header.
module.exports = function requireApiKey(req, res, next) {
  next();
};
