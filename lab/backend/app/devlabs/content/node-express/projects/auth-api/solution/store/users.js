let nextId = 1;
const users = [];

function createUser({ name, email, passwordHash, role = "student" }) {
  const user = { id: String(nextId++), name, email, passwordHash, role };
  users.push(user);
  return user;
}
function findByEmail(email) { return users.find((u) => u.email === email); }
function findById(id) { return users.find((u) => u.id === id); }
function toPublic(u) { return { id: u.id, name: u.name, email: u.email, role: u.role }; }

module.exports = { users, createUser, findByEmail, findById, toPublic };
