import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { useEffect } from 'react';

// Pages
import Home from './pages/Home';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import ElectionDetail from './pages/ElectionDetail';
import Results from './pages/Results';
import AuditLog from './pages/AuditLog';
import { useApp } from './context/AppContext';

// Protected Route Component
function ProtectedRoute({ children }) {
  const { isConnected } = useApp();
  const location = useLocation();

  if (!isConnected) {
    // Redirect toward the login page, but save the current location they were
    // trying to go to when they were redirected. This allows us to send them
    // along to that page after they login, which is a nicer user experience
    // than dropping them off on the home page.
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

// Scroll to top on route change
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// Layout Wrapper
const AppLayout = ({ children }) => (
  <div className="min-h-screen bg-navy-950 flex flex-col">
    <Navbar />
    <main className="flex-1 overflow-x-hidden">
      {children}
    </main>
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <Router>
          <ScrollToTop />
          <AppLayout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<LoginPage />} />
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/election/:id" 
                element={
                  <ProtectedRoute>
                    <ElectionDetail />
                  </ProtectedRoute>
                } 
              />
              <Route path="/results" element={<Results />} />
              <Route 
                path="/admin" 
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/audit-log" 
                element={
                  <ProtectedRoute>
                    <AuditLog />
                  </ProtectedRoute>
                } 
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
          
          <Toaster 
            position="bottom-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: 'rgba(9, 13, 46, 0.95)',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                borderRadius: '16px',
                fontSize: '14px',
                padding: '12px 18px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
              },
              success: {
                iconTheme: {
                  primary: '#7C3AED',
                  secondary: '#fff',
                },
              },
              error: {
                iconTheme: {
                  primary: '#f87171',
                  secondary: '#fff',
                },
              }
            }}
          />
        </Router>
      </AppProvider>
    </ErrorBoundary>
  );
}

