### Solution Walkthrough
- Tokenizing with `/[a-z0-9]+/g` handles punctuation and mixed whitespace in one pass.
- Sorting entries with a two-level comparator (`b[1] - a[1] || a[0].localeCompare(b[0])`) guarantees deterministic output on ties.
- A strict regex `/^\[(INFO|WARN|ERROR|DEBUG)\]\s+([a-zA-Z0-9_-]+):\s+(.+)$/` validates log lines cleanly.
