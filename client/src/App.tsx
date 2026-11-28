import { Navigate, Route, Routes } from 'react-router-dom';
import { Atmosphere } from './components/Atmosphere';
import { Home } from './pages/Home';
import { Host } from './pages/Host';
import { Join } from './pages/Join';

export function App() {
  return (
    <>
      <Atmosphere />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/host" element={<Host />} />
        <Route path="/join" element={<Join />} />
        <Route path="/join/:code" element={<Join />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
