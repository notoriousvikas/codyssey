let seq = 1;
const tasks = [];
const STATUSES = new Set(["todo", "in_progress", "done"]);

exports.listTasks = (req, res) => {
  let own = tasks.filter((t) => t.userId === req.user.id);
  if (req.query.status) own = own.filter((t) => t.status === req.query.status);
  res.json(own);
};

exports.createTask = (req, res) => {
  const { title = "", status = "todo" } = req.body || {};
  if (typeof title !== "string" || !title.trim()) return res.status(400).json({ error: "title required" });
  if (!STATUSES.has(status)) return res.status(400).json({ error: "invalid status" });
  const task = { id: String(seq++), title: title.trim(), status, userId: req.user.id };
  tasks.push(task);
  res.status(201).json(task);
};

exports.getTask = (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Not found" });
  if (task.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
  res.json(task);
};

exports.updateTask = (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Not found" });
  if (task.userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
  const { title, status } = req.body || {};
  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) return res.status(400).json({ error: "Invalid title" });
    task.title = title.trim();
  }
  if (status !== undefined) {
    if (!STATUSES.has(status)) return res.status(400).json({ error: "Invalid status" });
    task.status = status;
  }
  res.json(task);
};

exports.deleteTask = (req, res) => {
  const idx = tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  if (tasks[idx].userId !== req.user.id) return res.status(403).json({ error: "Forbidden" });
  const [removed] = tasks.splice(idx, 1);
  res.json({ deleted: true, id: removed.id });
};
