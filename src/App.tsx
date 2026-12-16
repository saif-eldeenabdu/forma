import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { StoreProvider } from './lib/store';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';

const Floor = lazy(() => import('./pages/Floor'));
const Exchange = lazy(() => import('./pages/Exchange'));
const Trade = lazy(() => import('./pages/Trade'));
const Dossiers = lazy(() => import('./pages/Dossiers'));
const Briefing = lazy(() => import('./pages/Briefing'));
const Dais = lazy(() => import('./pages/Dais'));
const Comms = lazy(() => import('./pages/Comms'));
const Gossip = lazy(() => import('./pages/Gossip'));
const Admin = lazy(() => import('./pages/Admin'));

const Fallback = () => <p className="label p-6">Loading module…</p>;

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <BrowserRouter>
          <Suspense fallback={<Fallback />}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="floor" element={<Floor />} />
                <Route path="exchange" element={<Exchange />} />
                <Route path="trade" element={<Trade />} />
                <Route path="comms" element={<Comms />} />
                <Route path="gossip" element={<Gossip />} />
                <Route path="gossip-box" element={<Gossip />} />
                <Route path="dossiers" element={<Dossiers />} />
                <Route path="dais" element={<Dais />} />
                <Route path="briefing" element={<Briefing />} />
                <Route path="guide" element={<Briefing />} />
                <Route path="admin" element={<Admin />} />
                <Route path="chair" element={<Admin />} />
                <Route path="*" element={<Dashboard />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </StoreProvider>
    </MotionConfig>
  );
}
