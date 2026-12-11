# Authentication with PyJWT

Hash passwords with a random salt (`hashlib.scrypt` or `bcrypt`), sign stateless JWTs with `jwt.encode(...)`, and extract the current user via a reusable `Depends(get_current_user)`.