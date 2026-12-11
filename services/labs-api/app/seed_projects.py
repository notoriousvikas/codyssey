from typing import Any, Dict, List


def _base_files(app_title: str, subtitle: str, hero_cta: str, extra_jsx: str = "") -> Dict[str, str]:
    return {
        "package.json": (
            '{\n'
            '  "name": "codyssey-studio-project",\n'
            '  "private": true,\n'
            '  "version": "1.0.0",\n'
            '  "dependencies": {\n'
            '    "react": "^18.3.1",\n'
            '    "react-dom": "^18.3.1"\n'
            '  }\n'
            '}\n'
        ),
        "index.css": (
            "* { box-sizing: border-box; margin: 0; padding: 0; }\n"
            "body {\n"
            "  font-family: Inter, system-ui, -apple-system, sans-serif;\n"
            "  background: #0b0e14;\n"
            "  color: #e2e8f0;\n"
            "  line-height: 1.6;\n"
            "}\n"
            ".container { max-width: 1040px; margin: 0 auto; padding: 0 20px; }\n"
            ".btn-primary {\n"
            "  background: #6366f1; color: #fff; border: none; padding: 10px 18px;\n"
            "  border-radius: 8px; font-weight: 600; cursor: pointer;\n"
            "}\n"
            ".btn-primary:hover { background: #4f46e5; }\n"
            "@media (max-width: 768px) {\n"
            "  .grid-responsive { grid-template-columns: 1fr !important; }\n"
            "}\n"
        ),
        "components/Navbar.jsx": (
            "function Navbar({ brand, links = [] }) {\n"
            "  return (\n"
            "    <header style={{\n"
            "      borderBottom: '1px solid #1e293b', padding: '14px 24px',\n"
            "      display: 'flex', alignItems: 'center', justifyContent: 'space-between',\n"
            "      background: '#0f131c'\n"
            "    }}>\n"
            "      <div style={{ fontWeight: 700, fontSize: 16, color: '#fff' }}>{brand}</div>\n"
            "      <nav style={{ display: 'flex', gap: 18, fontSize: 13, color: '#94a3b8' }}>\n"
            "        {links.map((item) => (\n"
            "          <a key={item} href={'#' + item.toLowerCase()} style={{ color: 'inherit', textDecoration: 'none' }}>\n"
            "            {item}\n"
            "          </a>\n"
            "        ))}\n"
            "      </nav>\n"
            "    </header>\n"
            "  );\n"
            "}\n"
        ),
        "components/Footer.jsx": (
            "function Footer({ text }) {\n"
            "  return (\n"
            "    <footer style={{\n"
            "      borderTop: '1px solid #1e293b', padding: '20px 24px',\n"
            "      marginTop: 48, textAlign: 'center', fontSize: 12, color: '#64748b'\n"
            "    }}>\n"
            "      {text}\n"
            "    </footer>\n"
            "  );\n"
            "}\n"
        ),
        "App.jsx": (
            "function App() {\n"
            "  const [count, setCount] = React.useState(0);\n"
            "  return (\n"
            "    <div>\n"
            f"      <Navbar brand=\"{app_title}\" links={{['Features', 'About', 'Contact']}} />\n"
            "      <main className=\"container\" style={{ paddingTop: 48, paddingBottom: 32 }}>\n"
            f"        <h1 style={{{{ fontSize: 32, fontWeight: 700, color: '#fff' }}}}>{app_title}</h1>\n"
            f"        <p style={{{{ color: '#94a3b8', marginTop: 10, maxWidth: 620 }}}}>{subtitle}</p>\n"
            "        <div style={{ marginTop: 24, display: 'flex', gap: 12, alignItems: 'center' }}>\n"
            f"          <button className=\"btn-primary\" onClick={{() => setCount((c) => c + 1)}}>\n"
            f"            {hero_cta} ({{count}})\n"
            "          </button>\n"
            "        </div>\n"
            f"{extra_jsx}"
            "      </main>\n"
            f"      <Footer text=\"Built in Codyssey Project Studio · {app_title}\" />\n"
            "    </div>\n"
            "  );\n"
            "}\n"
        ),
        "main.jsx": (
            "const root = ReactDOM.createRoot(document.getElementById('root'));\n"
            "root.render(<App />);\n"
        ),
    }


def _standard_requirements(feature_keyword: str, feature_desc: str) -> List[Dict[str, Any]]:
    return [
        {
            "id": "req_navbar",
            "title": "Modular Navbar Component",
            "category": "Component Structure",
            "description": "Define and render a reusable Navbar component in components/Navbar.jsx.",
            "check_type": "file_exists",
            "target_file": None,
            "pattern": "components/Navbar.jsx",
            "points": 20,
        },
        {
            "id": "req_footer",
            "title": "Modular Footer Component",
            "category": "Component Structure",
            "description": "Define and render a Footer component in components/Footer.jsx.",
            "check_type": "file_exists",
            "target_file": None,
            "pattern": "components/Footer.jsx",
            "points": 15,
        },
        {
            "id": "req_responsive",
            "title": "Responsive Media Query",
            "category": "Responsiveness",
            "description": "Include responsive CSS rules (@media) in index.css for mobile viewports.",
            "check_type": "contains",
            "target_file": "index.css",
            "pattern": "@media",
            "points": 20,
        },
        {
            "id": "req_state",
            "title": "Interactive React State",
            "category": "Functional",
            "description": "Use React state (useState) in App.jsx to drive interactive UI updates.",
            "check_type": "regex",
            "target_file": "App.jsx",
            "pattern": r"useState\(",
            "points": 20,
        },
        {
            "id": "req_feature",
            "title": "Core Feature Implementation",
            "category": "UI Implementation",
            "description": feature_desc,
            "check_type": "regex",
            "target_file": "App.jsx",
            "pattern": feature_keyword,
            "points": 25,
        },
    ]


async def seed_projects_data(db: Any) -> None:
    """Seed the 10 Project Studio projects if the projects collection is empty."""
    if await db["projects"].count_documents({}) > 0:
        return

    projects = [
        {
            "id": "proj_landing",
            "order": 1,
            "slug": "responsive-landing-page",
            "title": "Responsive SaaS Landing Page",
            "difficulty": "Beginner",
            "category": "Frontend / React",
            "tagline": "Craft a modern hero section, feature grid, pricing toggle, and responsive navbar.",
            "xp_reward": 150,
            "estimated_hours": 3,
            "tags": ["React", "CSS Grid", "Responsive"],
            "description": (
                "Build a high-converting SaaS landing page with a responsive navigation bar, "
                "hero call-to-action, three-column feature grid, and monthly/annual pricing toggle."
            ),
            "instructions": [
                "Customize components/Navbar.jsx with brand title and navigation links.",
                "Add a 3-column feature grid in App.jsx using CSS Grid.",
                "Implement a monthly/annual billing toggle using React.useState.",
                "Ensure @media breakpoints in index.css stack columns on mobile.",
            ],
            "files": _base_files(
                "NovaCloud",
                "Deploy serverless APIs and edge functions in seconds with zero configuration.",
                "Start Free Trial",
                extra_jsx=(
                    "        <section className=\"grid-responsive\" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 32 }}>\n"
                    "          {['Edge Routing', 'Auto Scaling', 'Zero Downtime'].map((f) => (\n"
                    "            <div key={f} style={{ padding: 18, borderRadius: 10, border: '1px solid #1e293b', background: '#0f131c' }}>\n"
                    "              <h3 style={{ fontSize: 15, fontWeight: 600 }}>{f}</h3>\n"
                    "              <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 6 }}>Production-grade infrastructure out of the box.</p>\n"
                    "            </div>\n"
                    "          ))}\n"
                    "        </section>\n"
                ),
            ),
            "requirements": _standard_requirements(r"<section", "Render a structured feature <section> in App.jsx."),
        },
        {
            "id": "proj_portfolio",
            "order": 2,
            "slug": "personal-portfolio-website",
            "title": "Personal Developer Portfolio",
            "difficulty": "Beginner",
            "category": "Frontend / React",
            "tagline": "Showcase projects, skills, and an interactive contact form with validation.",
            "xp_reward": 150,
            "estimated_hours": 3,
            "tags": ["React", "Forms", "UI"],
            "description": "Design and build a developer portfolio featuring project cards, skill tags, and an interactive contact form.",
            "instructions": [
                "Add an About & Skills section in App.jsx.",
                "Render at least 2 project cards with descriptions.",
                "Build an interactive contact form with submission feedback.",
            ],
            "files": _base_files(
                "DevPortfolio",
                "Full-stack software engineer specializing in distributed systems and developer tools.",
                "View Projects",
            ),
            "requirements": _standard_requirements(r"<form|project", "Include a portfolio project showcase or contact form in App.jsx."),
        },
        {
            "id": "proj_spotify",
            "order": 3,
            "slug": "spotify-music-interface",
            "title": "Spotify-Inspired Music Interface",
            "difficulty": "Intermediate",
            "category": "Frontend / React",
            "tagline": "Build a playlist sidebar, track list, search filter, and interactive player bar.",
            "xp_reward": 220,
            "estimated_hours": 5,
            "tags": ["React", "State", "Audio UI"],
            "description": "Create a dark-themed music streaming UI with playlists, track selection, play/pause state, and progress bar.",
            "instructions": [
                "Maintain an array of tracks with title, artist, and duration.",
                "Add click-to-play track selection and a play/pause toggle.",
                "Include a search input to filter tracks dynamically.",
            ],
            "files": _base_files(
                "PulseStream",
                "Curated focus playlists and lossless audio streaming interface.",
                "Play Featured Mix",
            ),
            "requirements": _standard_requirements(r"track|playlist|play", "Implement track list and play/pause state in App.jsx."),
        },
        {
            "id": "proj_ecommerce",
            "order": 4,
            "slug": "ecommerce-product-page",
            "title": "E-Commerce Product Page",
            "difficulty": "Intermediate",
            "category": "Frontend / React",
            "tagline": "Interactive variant selector, image gallery, quantity controls, and cart drawer.",
            "xp_reward": 220,
            "estimated_hours": 5,
            "tags": ["React", "Cart State", "CSS"],
            "description": "Build a product detail page with color/size variant selection, dynamic pricing, and an Add to Cart counter.",
            "instructions": [
                "Add variant buttons (e.g. sizes or colors) stored in React state.",
                "Implement an Add to Cart button and live cart badge count.",
            ],
            "files": _base_files(
                "Atelier Audio",
                "Studio-grade wireless ANC headphones engineered for clarity.",
                "Add to Cart",
            ),
            "requirements": _standard_requirements(r"cart|price|variant", "Implement cart or variant selection in App.jsx."),
        },
        {
            "id": "proj_tasks",
            "order": 5,
            "slug": "react-task-manager",
            "title": "React Task Management App",
            "difficulty": "Intermediate",
            "category": "Frontend / React",
            "tagline": "Create, filter, complete, and delete tasks with priority tags.",
            "xp_reward": 240,
            "estimated_hours": 5,
            "tags": ["React", "CRUD", "Filters"],
            "description": "Build a Kanban/list task manager supporting task creation, completion toggles, deletion, and status filters.",
            "instructions": [
                "Add an input + Add button to append new tasks to state.",
                "Support toggling completed state and deleting tasks.",
                "Add All / Active / Completed filter buttons.",
            ],
            "files": _base_files(
                "TaskFlow",
                "Organize sprints, track blockers, and ship on schedule.",
                "Add Sample Task",
            ),
            "requirements": _standard_requirements(r"task|todo|filter", "Implement task list state and filtering in App.jsx."),
        },
        {
            "id": "proj_weather",
            "order": 6,
            "slug": "weather-dashboard",
            "title": "Interactive Weather Dashboard",
            "difficulty": "Intermediate",
            "category": "Frontend / React",
            "tagline": "City switcher, °C/°F unit toggle, 5-day forecast cards, and metrics.",
            "xp_reward": 240,
            "estimated_hours": 4,
            "tags": ["React", "Data UI", "Charts"],
            "description": "Create a weather dashboard with city search, temperature unit conversion, humidity/wind metrics, and forecast cards.",
            "instructions": [
                "Support switching between at least 3 cities.",
                "Add a °C / °F toggle that converts displayed temperatures.",
            ],
            "files": _base_files(
                "Atmosphere",
                "Real-time meteorological telemetry and 5-day regional forecasts.",
                "Switch Unit (°C/°F)",
            ),
            "requirements": _standard_requirements(r"weather|temp|forecast|city", "Render weather forecast metrics in App.jsx."),
        },
        {
            "id": "proj_chat",
            "order": 7,
            "slug": "realtime-chat-interface",
            "title": "Real-Time Chat Interface",
            "difficulty": "Advanced",
            "category": "Frontend / React",
            "tagline": "Channel sidebar, message thread, typing indicator, and message composer.",
            "xp_reward": 300,
            "estimated_hours": 6,
            "tags": ["React", "Messaging", "UX"],
            "description": "Build a Slack/Discord-inspired chat UI with multiple channels, live message sending, and timestamps.",
            "instructions": [
                "Render a channel list and switch active channels.",
                "Allow typing and sending new messages into the active channel.",
            ],
            "files": _base_files(
                "RelayChat",
                "Low-latency team channels and threaded engineering discussions.",
                "Send Ping",
            ),
            "requirements": _standard_requirements(r"message|channel|send", "Implement channel/message state in App.jsx."),
        },
        {
            "id": "proj_admin",
            "order": 8,
            "slug": "admin-analytics-dashboard",
            "title": "Admin Analytics Dashboard",
            "difficulty": "Advanced",
            "category": "Frontend / React",
            "tagline": "KPI cards, sortable data table, search filter, and role badges.",
            "xp_reward": 320,
            "estimated_hours": 6,
            "tags": ["React", "Tables", "Analytics"],
            "description": "Design an enterprise admin console with KPI summary cards, searchable user/order table, and status filters.",
            "instructions": [
                "Display 4 KPI cards at the top of the dashboard.",
                "Render a searchable, filterable table of records.",
            ],
            "files": _base_files(
                "OpsConsole",
                "Unified operational metrics, audit logs, and user management.",
                "Refresh Metrics",
            ),
            "requirements": _standard_requirements(r"<table|metric|kpi|admin", "Implement KPI cards or data table in App.jsx."),
        },
        {
            "id": "proj_auth",
            "order": 9,
            "slug": "complete-authentication-ui",
            "title": "Complete Authentication UI",
            "difficulty": "Advanced",
            "category": "Frontend / React",
            "tagline": "Sign In / Sign Up tabs, password strength meter, and validation errors.",
            "xp_reward": 300,
            "estimated_hours": 5,
            "tags": ["React", "Forms", "Security UI"],
            "description": "Build a polished auth flow with Sign In, Sign Up, Forgot Password views, and live password strength validation.",
            "instructions": [
                "Toggle between Sign In and Sign Up modes.",
                "Validate email format and password length with inline error messages.",
            ],
            "files": _base_files(
                "VaultAuth",
                "Zero-trust authentication portal with MFA and session controls.",
                "Toggle Auth Mode",
            ),
            "requirements": _standard_requirements(r"password|email|login|sign", "Implement authentication form fields and validation in App.jsx."),
        },
        {
            "id": "proj_multipage",
            "order": 10,
            "slug": "multipage-react-application",
            "title": "Multi-Page React Application",
            "difficulty": "Expert",
            "category": "Frontend / React",
            "tagline": "Client-side view routing, shared layout shell, nested state, and settings.",
            "xp_reward": 400,
            "estimated_hours": 8,
            "tags": ["React", "Architecture", "Routing"],
            "description": "Architect a multi-page React application with client-side navigation, shared persistent state, and modular components.",
            "instructions": [
                "Implement at least 3 distinct views/pages (Home, Explore, Settings).",
                "Persist user preferences in top-level React state across views.",
            ],
            "files": _base_files(
                "WorkspaceOS",
                "Modular multi-view React application with shared state architecture.",
                "Switch View",
            ),
            "requirements": _standard_requirements(r"page|route|view|tab", "Implement multi-page/view navigation in App.jsx."),
        },
    ]

    await db["projects"].insert_many(projects)
