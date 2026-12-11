const jwt = require("jsonwebtoken");

// Implement authenticate and requireRole(role)
function authenticate(req, res, next) { next(); }
function requireRole(role) { return (req, res, next) => next(); }

module.exports = { authenticate, requireRole };
