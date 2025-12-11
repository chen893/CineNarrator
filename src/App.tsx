import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSettingsStore } from '@/stores/settingsStore';
import AppLayout from '@/components/Layout/AppLayout';
import Home from '@/pages/Home';
import Setup from '@/pages/Setup';
import Settings from '@/pages/Settings';
import Project from '@/pages/Project';

function App() {
  const { setupCompleted } = useSettingsStore();

  return (
    <BrowserRouter>
      <Routes>
        {/* 首次启动引导 */}
        <Route
          path="/setup"
          element={setupCompleted ? <Navigate to="/" replace /> : <Setup />}
        />

        {/* 主应用路由 */}
        <Route element={<AppLayout />}>
          <Route
            path="/"
            element={!setupCompleted ? <Navigate to="/setup" replace /> : <Home />}
          />
          <Route path="/settings" element={<Settings />} />
          <Route path="/project/:id/*" element={<Project />} />
        </Route>

        {/* 404 重定向 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
