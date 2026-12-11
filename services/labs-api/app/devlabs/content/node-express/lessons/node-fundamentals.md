# Node.js Fundamentals

Node.js runs JavaScript on Google's V8 engine outside the browser, paired with **libuv** for non-blocking I/O.

## The Event Loop
Node executes your JavaScript on a single main thread. Blocking that thread (e.g., `fs.readFileSync` in a hot route or an `O(n²)` loop over huge arrays) stalls every concurrent request. Prefer async APIs (`async/await`, Promises) and clean data structures (`Map`, `Set`).

## Key Patterns
- Always handle rejected promises (`try/catch` inside `async` functions).
- Prefer pure helper functions for data transformation so they are easy to test in isolation.
