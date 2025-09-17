// App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
  import { useEffect } from 'react';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext'; 
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import SubmitExpense from './pages/SubmitExpense';
import RequestTracker from "./pages/RequestTracker";

import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword.jsx';
import MyExpenses from './pages/MyExpenses';
import PendingExpenses from './pages/PendingExpenses';
import ApprovedExpenses from './pages/ApprovedExpenses';
import RejectedExpenses from './pages/RejectedExpenses';
import ProcessedPayments from './pages/ProcessedPayments';
import ManagerHistory from './pages/ManagerHistory';
import FinanceDashboard from './pages/FinanceDashboard';
import LoadingSpinner from './components/LoadingSpinner';

// Protected route component using the AuthContext
const ProtectedRoute = ({ children }) => {
  const { currentUser, loading, isAuthenticated } = useAuth();
  
  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
        <LoadingSpinner />
      </div>
    );
  }
  
  if (!isAuthenticated()) {
    return <Navigate to="/login" />;
  }

  return (
    <>
      {children}
    </>
  );
};

function AppContent() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Protected Routes */}
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/submit-expense" element={<ProtectedRoute><SubmitExpense /></ProtectedRoute>} />
        <Route path="/request-tracker" element={<ProtectedRoute><RequestTracker /></ProtectedRoute>} />
        <Route path="/my-expenses" element={<ProtectedRoute><MyExpenses /></ProtectedRoute>} />
        <Route path="/pending-expenses" element={<ProtectedRoute><PendingExpenses /></ProtectedRoute>} />
        <Route path="/approved-expenses" element={<ProtectedRoute><ApprovedExpenses /></ProtectedRoute>} />
        <Route path="/rejected-expenses" element={<ProtectedRoute><RejectedExpenses /></ProtectedRoute>} />
        <Route path="/processed-payments" element={<ProtectedRoute><ProcessedPayments /></ProtectedRoute>} />
        <Route path="/manager-history" element={<ProtectedRoute><ManagerHistory /></ProtectedRoute>} />
        <Route path="/finance-dashboard" element={<ProtectedRoute><FinanceDashboard /></ProtectedRoute>} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;