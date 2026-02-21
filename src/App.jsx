import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import GeneratePage from './pages/GeneratePage';
import DiscoverPage from './pages/DiscoverPage';
import FavoritesPage from './pages/FavoritesPage';
import RecipeDetailPage from './pages/RecipeDetailPage';
import MealPlanPage from './pages/MealPlanPage';
import ShoppingListPage from './pages/ShoppingListPage';
import CommunityPage from './pages/CommunityPage';
import SettingsPage from './pages/SettingsPage';
import LoginPage from './pages/LoginPage';

const PageWrapper = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
    style={{ minHeight: '100vh' }}
  >
    {children}
  </motion.div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const { isInitialized } = useApp();

  if (authLoading) return (
    <div className="full-page-loader">
      <div className="loader-content">
        <div className="loader-emoji">👨‍🍳</div>
        <h3>FlavorAI is heating up...</h3>
        <p>Signing you in</p>
      </div>
    </div>
  );

  if (!user) return <Navigate to="/login" />;

  // Wait for Firestore data sync
  if (!isInitialized) return (
    <div className="full-page-loader">
      <div className="loader-content">
        <div className="loader-emoji">☁️</div>
        <h3>Syncing your kitchen...</h3>
        <p>Restoring your recipes and meal plans</p>
      </div>
    </div>
  );

  return children;
};

function AnimatedRoutes() {
  const location = useLocation();
  const { user } = useAuth();

  return (
    <div className="app-layout">
      {user && <Sidebar />}
      <main className="main-content" style={{ marginLeft: user ? '280px' : '0' }}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/login" element={<PageWrapper><LoginPage /></PageWrapper>} />

            <Route path="/" element={<ProtectedRoute><PageWrapper><GeneratePage /></PageWrapper></ProtectedRoute>} />
            <Route path="/discover" element={<ProtectedRoute><PageWrapper><DiscoverPage /></PageWrapper></ProtectedRoute>} />
            <Route path="/favorites" element={<ProtectedRoute><PageWrapper><FavoritesPage /></PageWrapper></ProtectedRoute>} />
            <Route path="/recipe/:id" element={<ProtectedRoute><PageWrapper><RecipeDetailPage /></PageWrapper></ProtectedRoute>} />
            <Route path="/meal-plan" element={<ProtectedRoute><PageWrapper><MealPlanPage /></PageWrapper></ProtectedRoute>} />
            <Route path="/shopping-list" element={<ProtectedRoute><PageWrapper><ShoppingListPage /></PageWrapper></ProtectedRoute>} />
            <Route path="/community" element={<ProtectedRoute><PageWrapper><CommunityPage /></PageWrapper></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><PageWrapper><SettingsPage /></PageWrapper></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </AnimatePresence>
      </main>
      <Toast />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <div className="app">
            <AnimatedRoutes />
          </div>
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
