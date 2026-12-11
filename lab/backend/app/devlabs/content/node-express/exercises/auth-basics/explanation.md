### Solution Walkthrough
Using `bcrypt.hash(password, 10)` protects passwords at rest, and `jwt.verify(token, process.env.JWT_SECRET)` validates both signature and expiry before granting access to `/auth/me`.
