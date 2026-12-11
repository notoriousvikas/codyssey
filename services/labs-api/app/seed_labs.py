from typing import Any


async def seed_labs_data(db: Any) -> None:
    """Seed Frontend, Backend (FastAPI + Express.js), Database, CS, and AI/ML labs."""

    labs = [
        # FRONTEND LABS
        {
            "id": "lab_fe_html",
            "order": 1,
            "slug": "semantic-html-forms",
            "title": "Semantic HTML & Accessible Forms",
            "category": "frontend",
            "subcategory": "HTML",
            "difficulty": "Beginner",
            "objective": "Structure a semantic page using header, main, section, and accessible form labels.",
            "xp_reward": 75,
            "language": "html",
            "concept_intro": "Semantic landmarks (<header>, <main>, <article>, <footer>) improve screen-reader navigation and SEO.",
            "instructions": [
                "Wrap the page title in a <header> element.",
                "Place the registration form inside <main> with <label for='...'> bindings.",
                "Add a submit <button type='submit'>.",
            ],
            "starter_code": (
                "<header>\n  <h1>Developer Summit</h1>\n</header>\n"
                "<main>\n  <form>\n    <label for=\"email\">Email</label>\n"
                "    <input id=\"email\" type=\"email\" required placeholder=\"you@dev.io\" />\n"
                "    <button type=\"submit\">Register</button>\n  </form>\n</main>\n"
            ),
            "hints": ["Every <input> should have a matching <label for='id'>."],
            "tasks": [
                {"id": "t1", "title": "Use <header> and <main> landmarks", "check_type": "regex", "pattern": r"<header>.*<main>", "points": 35},
                {"id": "t2", "title": "Include <label> for form input", "check_type": "contains", "pattern": "<label", "points": 35},
                {"id": "t3", "title": "Include submit button", "check_type": "contains", "pattern": "<button", "points": 30},
            ],
        },
        {
            "id": "lab_fe_css",
            "order": 2,
            "slug": "css-flexbox-grid-layout",
            "title": "CSS Flexbox & Grid Responsive Cards",
            "category": "frontend",
            "subcategory": "CSS",
            "difficulty": "Beginner",
            "objective": "Build a responsive 3-column card grid using CSS Grid and Flexbox alignment.",
            "xp_reward": 80,
            "language": "html",
            "concept_intro": "CSS Grid excels at 2D card layouts while Flexbox handles 1D alignment inside each card.",
            "instructions": [
                "Use display: grid with grid-template-columns on .cards.",
                "Use @media (max-width: 640px) to stack columns on small screens.",
            ],
            "starter_code": (
                "<style>\n"
                "  body { font-family: sans-serif; background: #0f172a; color: #e2e8f0; padding: 20px; }\n"
                "  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }\n"
                "  .card { background: #1e293b; padding: 16px; border-radius: 10px; display: flex; flex-direction: column; gap: 8px; }\n"
                "  @media (max-width: 640px) { .cards { grid-template-columns: 1fr; } }\n"
                "</style>\n"
                "<div class=\"cards\">\n"
                "  <div class=\"card\"><h3>Flexbox</h3><p>1D alignment</p></div>\n"
                "  <div class=\"card\"><h3>Grid</h3><p>2D tracks</p></div>\n"
                "  <div class=\"card\"><h3>Media</h3><p>Responsive</p></div>\n"
                "</div>\n"
            ),
            "hints": ["Use repeat(3, 1fr) for equal-width columns."],
            "tasks": [
                {"id": "t1", "title": "Use display: grid", "check_type": "contains", "pattern": "display: grid", "points": 40},
                {"id": "t2", "title": "Use display: flex", "check_type": "contains", "pattern": "display: flex", "points": 30},
                {"id": "t3", "title": "Add @media breakpoint", "check_type": "contains", "pattern": "@media", "points": 30},
            ],
        },
        {
            "id": "lab_fe_js",
            "order": 3,
            "slug": "js-async-promises-dom",
            "title": "Async JavaScript, Promises & Array Methods",
            "category": "frontend",
            "subcategory": "JavaScript",
            "difficulty": "Intermediate",
            "objective": "Use async/await, Promises, and Array.filter/map to render filtered data into the DOM.",
            "xp_reward": 100,
            "language": "html",
            "concept_intro": "Modern JavaScript combines async/await with immutable array transformations (.filter, .map) for clean UI updates.",
            "instructions": [
                "Create an async function loadUsers() that awaits a Promise.",
                "Filter active users and render them into #list.",
            ],
            "starter_code": (
                "<div id=\"list\" style=\"font-family:sans-serif;color:#e2e8f0;background:#0f172a;padding:16px;\">Loading...</div>\n"
                "<script>\n"
                "  async function loadUsers() {\n"
                "    const users = await Promise.resolve([\n"
                "      { name: 'Aarav', active: true },\n"
                "      { name: 'Maya', active: true },\n"
                "      { name: 'Guest', active: false }\n"
                "    ]);\n"
                "    const active = users.filter(u => u.active).map(u => `<li>${u.name}</li>`).join('');\n"
                "    document.getElementById('list').innerHTML = `<ul>${active}</ul>`;\n"
                "  }\n"
                "  loadUsers();\n"
                "</script>\n"
            ),
            "hints": ["Use users.filter(...).map(...) to build the HTML list."],
            "tasks": [
                {"id": "t1", "title": "Define async function", "check_type": "contains", "pattern": "async function", "points": 35},
                {"id": "t2", "title": "Use await", "check_type": "contains", "pattern": "await", "points": 35},
                {"id": "t3", "title": "Use .filter and .map", "check_type": "regex", "pattern": r"\.filter\(.*\.map\(", "points": 30},
            ],
        },
        {
            "id": "lab_fe_react",
            "order": 4,
            "slug": "react-hooks-state",
            "title": "React Components, Props & Custom Hooks",
            "category": "frontend",
            "subcategory": "React",
            "difficulty": "Intermediate",
            "objective": "Build a stateful counter & filter component using React useState and useEffect hooks.",
            "xp_reward": 120,
            "language": "javascript",
            "concept_intro": "Hooks let function components manage local state (useState) and side effects (useEffect) cleanly.",
            "instructions": [
                "Use React.useState for state management.",
                "Pass props to a child component.",
            ],
            "starter_code": (
                "function Badge({ label }) {\n"
                "  return <span style={{ padding: '4px 10px', background: '#312e81', borderRadius: 6 }}>{label}</span>;\n"
                "}\n"
                "function App() {\n"
                "  const [count, setCount] = React.useState(1);\n"
                "  return (\n"
                "    <div style={{ padding: 24, fontFamily: 'sans-serif', color: '#e2e8f0', background: '#0b0e14', minHeight: '100vh' }}>\n"
                "      <Badge label={`Level ${count}`} />\n"
                "      <button onClick={() => setCount(c => c + 1)} style={{ marginLeft: 12, padding: '6px 12px' }}>Level Up</button>\n"
                "    </div>\n"
                "  );\n"
                "}\n"
            ),
            "hints": ["Destructure props in Badge({ label })."],
            "tasks": [
                {"id": "t1", "title": "Use React.useState", "check_type": "contains", "pattern": "useState", "points": 50},
                {"id": "t2", "title": "Render child component with props", "check_type": "contains", "pattern": "<Badge", "points": 50},
            ],
        },
        # BACKEND LABS
        {
            "id": "lab_be_rest",
            "order": 1,
            "slug": "first-rest-api",
            "title": "Create Your First FastAPI REST API",
            "category": "backend",
            "subcategory": "REST APIs",
            "difficulty": "Beginner",
            "objective": "Expose GET and POST endpoints in FastAPI with Pydantic request validation.",
            "xp_reward": 90,
            "language": "python",
            "concept_intro": "FastAPI uses Python type hints and Pydantic models to validate request payloads and serialize JSON automatically.",
            "instructions": [
                "Define a Pydantic model Item(BaseModel).",
                "Implement @app.get('/items') and @app.post('/items').",
                "Test both endpoints in the integrated API tester.",
            ],
            "starter_code": (
                "from fastapi import FastAPI\nfrom pydantic import BaseModel\n\n"
                "app = FastAPI()\n\nclass Item(BaseModel):\n    name: str\n    price: float\n\n"
                "@app.get('/items')\ndef list_items():\n    return [{'id': 1, 'name': 'Keyboard', 'price': 99.0}]\n\n"
                "@app.post('/items')\ndef create_item(item: Item):\n    return {'created': item}\n"
            ),
            "hints": ["Use @app.get and @app.post decorators."],
            "tasks": [
                {"id": "t1", "title": "Define Pydantic BaseModel", "check_type": "contains", "pattern": "BaseModel", "points": 35},
                {"id": "t2", "title": "Implement GET /items", "check_type": "contains", "pattern": "@app.get", "points": 35},
                {"id": "t3", "title": "Implement POST /items", "check_type": "contains", "pattern": "@app.post", "points": 30},
            ],
        },
        {
            "id": "lab_be_jwt",
            "order": 2,
            "slug": "jwt-auth-middleware",
            "title": "JWT Authentication & Protected Routes",
            "category": "backend",
            "subcategory": "Authentication",
            "difficulty": "Intermediate",
            "objective": "Implement Bearer token verification middleware and a /login endpoint.",
            "xp_reward": 130,
            "language": "python",
            "concept_intro": "Stateless JWT authentication signs user claims with a secret key and verifies the Authorization: Bearer header on protected routes.",
            "instructions": [
                "Implement /login returning an access_token.",
                "Verify Authorization Bearer header on protected endpoints.",
                "Test without and with Authorization header in the API tester.",
            ],
            "starter_code": (
                "from fastapi import FastAPI, Header, HTTPException\n\n"
                "app = FastAPI()\n\n"
                "@app.post('/login')\ndef login():\n    return {'access_token': 'demo.jwt.token', 'token_type': 'bearer'}\n\n"
                "@app.get('/protected')\ndef protected(authorization: str = Header(None)):\n"
                "    if not authorization or not authorization.startswith('Bearer '):\n"
                "        raise HTTPException(status_code=401, detail='Unauthorized')\n"
                "    return {'status': 'authenticated'}\n"
            ),
            "hints": ["Send `Authorization: Bearer demo.jwt.token` in the Headers box."],
            "tasks": [
                {"id": "t1", "title": "Implement /login endpoint", "check_type": "contains", "pattern": "/login", "points": 35},
                {"id": "t2", "title": "Check Bearer authorization", "check_type": "contains", "pattern": "Bearer", "points": 35},
                {"id": "t3", "title": "Raise 401 HTTPException", "check_type": "contains", "pattern": "401", "points": 30},
            ],
        },
        {
            "id": "lab_be_express_crud",
            "order": 3,
            "slug": "express-rest-crud",
            "title": "Express.js REST API & CRUD Endpoints",
            "category": "backend",
            "subcategory": "Node.js / Express",
            "difficulty": "Beginner",
            "objective": "Build GET, POST, PUT, and DELETE endpoints in Express.js with JSON middleware.",
            "xp_reward": 100,
            "language": "javascript",
            "concept_intro": "Express.js routes HTTP methods (app.get, app.post, app.put, app.delete) with middleware like express.json() to parse request bodies.",
            "instructions": [
                "Enable express.json() middleware.",
                "Implement GET /items, POST /items, and DELETE /items/:id.",
                "Test your Express endpoints in the integrated API tester.",
            ],
            "starter_code": (
                "const express = require('express');\n"
                "const app = express();\n"
                "app.use(express.json());\n\n"
                "let items = [{ id: 1, name: 'Express Gateway' }];\n\n"
                "app.get('/items', (req, res) => {\n"
                "  res.json({ items });\n"
                "});\n\n"
                "app.post('/items', (req, res) => {\n"
                "  const item = { id: items.length + 1, ...req.body };\n"
                "  items.push(item);\n"
                "  res.status(201).json(item);\n"
                "});\n\n"
                "app.delete('/items/:id', (req, res) => {\n"
                "  items = items.filter((i) => i.id !== Number(req.params.id));\n"
                "  res.json({ deleted: true });\n"
                "});\n"
            ),
            "hints": ["Remember to call app.use(express.json()) before defining POST routes."],
            "tasks": [
                {"id": "t1", "title": "Enable express.json() middleware", "check_type": "contains", "pattern": "express.json()", "points": 30},
                {"id": "t2", "title": "Define GET and POST /items", "check_type": "regex", "pattern": r"app\.get\(.*app\.post\(", "points": 40},
                {"id": "t3", "title": "Define DELETE /items/:id", "check_type": "contains", "pattern": "app.delete(", "points": 30},
            ],
        },
        {
            "id": "lab_be_express_middleware",
            "order": 4,
            "slug": "express-rate-limit-middleware",
            "title": "Express.js Rate Limiting & Error Middleware",
            "category": "backend",
            "subcategory": "Node.js / Express",
            "difficulty": "Intermediate",
            "objective": "Write custom Express middleware for request rate limiting (429) and centralized error handling.",
            "xp_reward": 135,
            "language": "javascript",
            "concept_intro": "Express middleware functions (req, res, next) intercept requests to enforce rate limits, logging, or authentication before reaching route handlers.",
            "instructions": [
                "Track request counts per IP in a Map.",
                "Return HTTP 429 when requests exceed the limit, otherwise call next().",
                "Add a 4-argument error-handling middleware (err, req, res, next).",
            ],
            "starter_code": (
                "const express = require('express');\n"
                "const app = express();\n"
                "const hits = new Map();\n\n"
                "function rateLimiter(req, res, next) {\n"
                "  const count = (hits.get(req.ip) || 0) + 1;\n"
                "  hits.set(req.ip, count);\n"
                "  if (count > 5) {\n"
                "    return res.status(429).json({ error: 'Too Many Requests' });\n"
                "  }\n"
                "  next();\n"
                "}\n\n"
                "app.use(rateLimiter);\n\n"
                "app.get('/items', (req, res) => res.json({ ok: true }));\n\n"
                "app.use((err, req, res, next) => {\n"
                "  res.status(500).json({ error: err.message });\n"
                "});\n"
            ),
            "hints": ["Call next() to pass control to the next middleware/route."],
            "tasks": [
                {"id": "t1", "title": "Define middleware with next()", "check_type": "contains", "pattern": "next()", "points": 35},
                {"id": "t2", "title": "Return 429 status on limit", "check_type": "contains", "pattern": "429", "points": 35},
                {"id": "t3", "title": "Add error handler (err, req, res, next)", "check_type": "regex", "pattern": r"\(err,\s*req,\s*res,\s*next\)", "points": 30},
            ],
        },
        # DATABASE LABS
        {
            "id": "lab_db_sql",
            "order": 1,
            "slug": "sql-joins-aggregations",
            "title": "SQL Joins, Filtering & Aggregations",
            "category": "database",
            "subcategory": "SQL / PostgreSQL",
            "difficulty": "Beginner",
            "objective": "Query relational tables using JOIN, GROUP BY, and ORDER BY.",
            "xp_reward": 100,
            "language": "sql",
            "concept_intro": "Relational databases normalize data across tables (students, courses, enrollments) and combine them with JOINs.",
            "instructions": [
                "Run a SELECT query joining students and enrollments.",
                "Group or order results by XP or progress.",
            ],
            "starter_code": (
                "SELECT s.name, s.track, s.xp, e.progress_pct\n"
                "FROM students s\n"
                "JOIN enrollments e ON s.id = e.student_id\n"
                "ORDER BY s.xp DESC;"
            ),
            "hints": ["Tables available: students(id, name, track, xp, level), courses(id, title, category), enrollments(student_id, course_id, progress_pct)."],
            "tasks": [
                {"id": "t1", "title": "Use SELECT and FROM", "check_type": "regex", "pattern": r"SELECT.*FROM", "points": 40},
                {"id": "t2", "title": "Join tables", "check_type": "regex", "pattern": r"JOIN", "points": 60},
            ],
            "sample_data": {"tables": ["students", "courses", "enrollments"]},
        },
        {
            "id": "lab_db_mongo",
            "order": 2,
            "slug": "mongodb-document-queries",
            "title": "MongoDB Document Queries & Filtering",
            "category": "database",
            "subcategory": "MongoDB",
            "difficulty": "Intermediate",
            "objective": "Filter JSON documents in MongoDB collections using db.<collection>.find().",
            "xp_reward": 110,
            "language": "javascript",
            "concept_intro": "MongoDB stores flexible BSON/JSON documents in collections and supports rich query filters.",
            "instructions": [
                "Query db.students.find({\"track\": \"Full-Stack\"}) or db.submissions.find({}).",
            ],
            "starter_code": 'db.students.find({"track": "Full-Stack"})',
            "hints": ["Available collections: students, submissions."],
            "tasks": [
                {"id": "t1", "title": "Execute db.<collection>.find()", "check_type": "regex", "pattern": r"db\.\w+\.find\(", "points": 100},
            ],
        },
        {
            "id": "lab_db_redis",
            "order": 3,
            "slug": "redis-caching-rate-limit",
            "title": "Redis Caching & Rate Limiting",
            "category": "database",
            "subcategory": "Redis",
            "difficulty": "Intermediate",
            "objective": "Use Redis GET, SET, INCR, and KEYS commands for low-latency caching.",
            "xp_reward": 110,
            "language": "plaintext",
            "concept_intro": "Redis is an in-memory key-value store ideal for sub-millisecond caching, session state, and atomic rate-limit counters.",
            "instructions": [
                "Run SET, GET, INCR, and KEYS commands in the Redis query console.",
            ],
            "starter_code": "KEYS *\nGET cache:top_problem\nINCR rate_limit:127.0.0.1\nSET session:demo active",
            "hints": ["Supported commands: GET, SET, INCR, DEL, KEYS."],
            "tasks": [
                {"id": "t1", "title": "Use SET or GET", "check_type": "regex", "pattern": r"(SET|GET)\s+", "points": 50},
                {"id": "t2", "title": "Use INCR counter", "check_type": "contains", "pattern": "INCR", "points": 50},
            ],
        },
        # AI/ML LABS
        {
            "id": "lab_aiml_1",
            "order": 1,
            "slug": "ml-gradient-descent-notebook",
            "title": "Linear Regression & Gradient Descent",
            "category": "aiml",
            "subcategory": "Model Training",
            "difficulty": "Intermediate",
            "objective": "Train a linear model y = wx + b from scratch using gradient descent in Python.",
            "xp_reward": 140,
            "language": "python",
            "concept_intro": "Gradient descent iteratively updates model weights w and bias b in the opposite direction of the MSE loss gradient.",
            "instructions": [
                "Run Cell 1 to inspect the training dataset.",
                "Run Cell 2 to train the model for 50 epochs and observe loss decreasing.",
            ],
            "starter_code": (
                "X = [1, 2, 3, 4, 5]\n"
                "y = [3, 5, 7, 9, 11]  # true: 2x + 1\n"
                "w, b, lr = 0.0, 0.0, 0.02\n"
                "for epoch in range(1, 51):\n"
                "    dw = sum(2 * ((w*xi + b) - yi) * xi for xi, yi in zip(X, y)) / len(X)\n"
                "    db = sum(2 * ((w*xi + b) - yi) for xi, yi in zip(X, y)) / len(X)\n"
                "    w -= lr * dw\n"
                "    b -= lr * db\n"
                "    if epoch % 10 == 0:\n"
                "        loss = sum(((w*xi + b) - yi)**2 for xi, yi in zip(X, y)) / len(X)\n"
                "        print(f'Epoch {epoch:2d} | loss={loss:.4f} | w={w:.3f}, b={b:.3f}')\n"
            ),
            "hints": ["Click Run Cell to execute this Python code inside the isolated Sandbox!"],
            "tasks": [
                {"id": "t1", "title": "Implement training loop", "check_type": "contains", "pattern": "for epoch", "points": 50},
                {"id": "t2", "title": "Update weights w and b", "check_type": "contains", "pattern": "w -=", "points": 50},
            ],
        },
    ]

    for lab in labs:
        if not await db["labs"].find_one({"id": lab["id"]}):
            await db["labs"].insert_one(lab)

    # Also ensure ach_lab_explorer exists in achievements
    if not await db["achievements"].find_one({"id": "ach_lab_explorer"}):
        await db["achievements"].insert_one(
            {
                "id": "ach_lab_explorer",
                "code": "ach_lab_explorer",
                "title": "Lab Explorer",
                "description": "Complete 5 interactive labs across Frontend, Backend, Database, or AI/ML.",
                "icon": "flask",
                "xp_bonus": 150,
            }
        )
