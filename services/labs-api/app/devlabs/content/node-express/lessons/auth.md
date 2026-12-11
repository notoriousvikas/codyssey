# Authentication and Authorization

- **Authentication** verifies *who* the caller is (register -> hash password with `bcrypt`, login -> verify password and sign a `JWT` using `process.env.JWT_SECRET`).
- **Authorization** verifies *what* they are allowed to do (role checks like `admin`, and resource ownership checks like `task.userId === req.user.id`).
- Never store plaintext passwords and never include `passwordHash` in API responses.
