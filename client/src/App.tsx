import { Navigate, Route, Routes } from 'react-router-dom';
import { Atmosphere } from './components/Atmosphere';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Home } from './pages/Home';
import { Host } from './pages/Host';
import { Join } from './pages/Join';

export function App() {
  return (
    <>
      <Atmosphere />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/host" element={<ErrorBoundary><Host /></ErrorBoundary>} />
        <Route path="/join" element={<ErrorBoundary><Join /></ErrorBoundary>} />
        <Route path="/join/:code" element={<ErrorBoundary><Join /></ErrorBoundary>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
