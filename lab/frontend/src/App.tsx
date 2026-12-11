import React from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { AppShell } from "./components/layout/AppShell";
import { DashboardPage } from "./pages/DashboardPage";
import { CodingArenaPage } from "./pages/CodingArenaPage";
import { ProblemWorkspacePage } from "./pages/ProblemWorkspacePage";
import { ProjectStudioPage } from "./pages/ProjectStudioPage";
import { ProjectWorkspacePage } from "./pages/ProjectWorkspacePage";
import { LabsHubPage } from "./pages/LabsHubPage";
import { BackendHubPage } from "./pages/BackendHubPage";
import { TechWorkspaceHubPage } from "./pages/TechWorkspaceHubPage";
import { FullStackProjectsPage } from "./pages/FullStackProjectsPage";
import { DevWorkspacePage } from "./pages/DevWorkspacePage";
import { DatabaseLabPage } from "./pages/DatabaseLabPage";
import { DebuggingHubPage } from "./pages/DebuggingHubPage";
import { DebuggingWorkspacePage } from "./pages/DebuggingWorkspacePage";
import { CSLabsPage } from "./pages/CSLabsPage";
import { AIMLLabsPage } from "./pages/AIMLLabsPage";
import { PlaygroundPage } from "./pages/PlaygroundPage";

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/labs" element={<LabsHubPage />} />
            <Route path="/labs/backend" element={<BackendHubPage />} />
            <Route path="/labs/frontend" element={<TechWorkspaceHubPage forcedTechId="frontend-js" />} />
            <Route path="/labs/database" element={<DatabaseLabPage />} />
            <Route path="/labs/debugging" element={<DebuggingHubPage />} />
            <Route path="/labs/debugging/:challengeId" element={<DebuggingWorkspacePage />} />
            <Route path="/labs/projects" element={<FullStackProjectsPage />} />
            <Route path="/labs/tech/:techId" element={<TechWorkspaceHubPage />} />
            <Route path="/labs/workspace/:techId/:kind/:itemId" element={<DevWorkspacePage />} />
            <Route path="/arena" element={<CodingArenaPage />} />
            <Route path="/arena/:slug" element={<ProblemWorkspacePage />} />
            <Route path="/studio" element={<ProjectStudioPage />} />
            <Route path="/studio/:slug" element={<ProjectWorkspacePage />} />
            <Route path="/labs/cs" element={<CSLabsPage />} />
            <Route path="/labs/aiml" element={<AIMLLabsPage />} />
            <Route path="/playground" element={<PlaygroundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
};

export default App;
