function validateSignup(data = {}) {
  const errors = {};
  const { username = "", email = "", password = "", confirmPassword = "" } = data;
  if (!/^[a-zA-Z0-9_]{3,}$/.test(username)) {
    errors.username = "Username must be at least 3 alphanumeric characters";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address";
  }
  if (typeof password !== "string" || password.length < 8 || !/\d/.test(password)) {
    errors.password = "Password must be 8+ characters and include a number";
  }
  if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match";
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
module.exports = { validateSignup };
