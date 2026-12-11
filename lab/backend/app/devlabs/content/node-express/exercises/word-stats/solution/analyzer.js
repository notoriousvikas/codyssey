function wordFrequency(text) {
  if (typeof text !== "string" || !text.trim()) return {};
  const tokens = text.toLowerCase().match(/[a-z0-9]+/g) || [];
  const counts = {};
  for (const t of tokens) counts[t] = (counts[t] || 0) + 1;
  return counts;
}

function topWords(text, n = 3) {
  const counts = wordFrequency(text);
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, Math.max(0, n))
    .map(([word, count]) => ({ word, count }));
}

function parseLogLine(line) {
  if (typeof line !== "string") return null;
  const m = /^\[(INFO|WARN|ERROR|DEBUG)\]\s+([a-zA-Z0-9_-]+):\s+(.+)$/.exec(line.trim());
  if (!m) return null;
  return { level: m[1], service: m[2], message: m[3].trim() };
}

module.exports = { wordFrequency, topWords, parseLogLine };
