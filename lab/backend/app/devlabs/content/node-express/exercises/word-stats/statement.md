# Log & Word Frequency Analyzer

Build a pure Node.js module in `analyzer.js` that processes text and structured server log lines.

## Expected Exports
1. **`wordFrequency(text)`**: Lowercases words, strips punctuation, and returns `{ [word]: count }`. Empty or whitespace input returns `{}`.
2. **`topWords(text, n = 3)`**: Returns up to `n` entries `[{ word, count }]` sorted by `count` descending, then alphabetically (`word` ascending).
3. **`parseLogLine(line)`**: Parses lines matching `[INFO] auth: User signed in` into `{ level: "INFO", service: "auth", message: "User signed in" }`. Returns `null` for malformed lines.
