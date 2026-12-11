import React, { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Swords,
  FolderGit2,
  Layout,
  Server,
  Database,
  Cpu,
  BrainCircuit,
  Bug,
  Terminal,
  Sun,
  Moon,
  Flame,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

const NAV_ITEMS = [
  { to: "/", label: "Campus Home", icon: LayoutDashboard, exact: true },
  { to: "/labs", label: "Developer Labs", icon: Terminal, exact: true },
  { to: "/labs/debugging", label: "AI Debugging Lab", icon: Bug },
  { to: "/labs/backend", label: "Backend Lab", icon: Server },
  { to: "/labs/frontend", label: "Frontend Lab", icon: Layout },
  { to: "/labs/database", label: "Database Lab", icon: Database },
  { to: "/arena", label: "DSA Lab (Arena)", icon: Swords },
  { to: "/labs/projects", label: "Full-Stack Projects", icon: FolderGit2 },
  { to: "/labs/cs", label: "CS Labs", icon: Cpu },
  { to: "/labs/aiml", label: "AI/ML Labs", icon: BrainCircuit },
  { to: "/playground", label: "Playground", icon: Terminal },
];

export const AppShell: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const isWorkspace = /^(\/arena\/.+|\/labs\/workspace\/.+|\/labs\/debugging\/.+|\/labs\/database)$/.test(location.pathname);
  const [collapsed, setCollapsed] = useState(isWorkspace);

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0b0e14] text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <aside
        className={`${
          collapsed ? "w-16" : "w-60"
        } shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0f131c] flex flex-col transition-all duration-200`}
      >
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80">
          {!collapsed && (
            <NavLink to="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-xs font-mono font-bold">
                C/
              </div>
              <span className="text-sm text-slate-900 dark:text-white">Codyssey Labs</span>
            </NavLink>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                    isActive
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent"
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
          {!collapsed && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Sandbox Online</span>
            </div>
          )}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
            title="Toggle theme"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0f131c]/80 backdrop-blur-sm flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
            <span>workspace</span>
            <span>/</span>
            <span className="text-slate-900 dark:text-slate-200 font-medium">
              {location.pathname === "/" ? "dashboard" : location.pathname.slice(1)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-medium">
              <Flame className="w-3.5 h-3.5" />
              <span>9d streak</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-medium">
              <Zap className="w-3.5 h-3.5" />
              <span>Lvl 4 · 890 XP</span>
            </div>
            <div
              className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-xs font-semibold text-slate-700 dark:text-slate-200"
              title="Aarav Sharma (@aarav_dev)"
            >
              AS
            </div>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
