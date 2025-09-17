// Dashboard.jsx
import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from '../context/ToastContext';
import Dialog from '../components/Dialog';
import Layout from '../components/Layout';
import ManagerRequests from "../components/ManagerRequests.jsx";
import LoadingSpinner from "../components/LoadingSpinner";
import SkeletonLoader from "../components/SkeletonLoader";
import { Link } from 'react-router-dom';
import { expenseApi } from "../config/api"; // Import the configured API
import { motion } from "framer-motion";

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState([]);
  const [error, setError] = useState(null);
  const [selectedExpenses, setSelectedExpenses] = useState([]);
  const [dialogConfig, setDialogConfig] = useState({
    show: false,
    type: null, // 'submit' or 'delete'
    error: ''
  });
  
  const { addToast } = useToast();

  // Animation variants
  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  const slideIn = {
    initial: { opacity: 0, x: -20 },
    animate: { opacity: 1, x: 0, transition: { duration: 0.5 } }
  };

  const staggerContainer = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const pulseAnimation = {
    animate: {
      scale: [1, 1.02, 1],
      transition: { duration: 2, repeat: Infinity, repeatType: "reverse" }
    }
  };

  const handleLogout = useCallback(() => {
    localStorage.removeItem("user");
    navigate("/login");
  }, [navigate]);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const res = await expenseApi.getUserExpenses(user.id);
      setExpenses(res.data || []);
    } catch (err) {
      console.error('Error fetching expenses:', err);
      setError('Failed to load draft expenses. Please try again.');
      addToast('Failed to load expenses', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadUser = async () => {
      try {
        const stored = localStorage.getItem("user");
        if (!stored) {
          navigate("/login");
          return;
        }
        const parsedUser = JSON.parse(stored);
        setUser(parsedUser);
      } catch (error) {
        console.error("Error parsing user data:", error);
        handleLogout();
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [navigate, handleLogout]);

  useEffect(() => {
    if (user) {
      fetchExpenses();
    }
  }, [user]);

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      // Only select draft expenses
      const draftExpenseIds = expenses
        .filter(exp => exp.status.toLowerCase() === 'draft')
        .map(exp => exp.id);
      setSelectedExpenses(draftExpenseIds);
    } else {
      setSelectedExpenses([]);
    }
  };

  const handleSelectExpense = (expenseId, status) => {
    // Only allow selecting draft expenses
    if (status.toLowerCase() !== 'draft') {
      addToast('Only draft expenses can be submitted', 'warning');
      return;
    }
    
    setSelectedExpenses(prev => 
      prev.includes(expenseId)
        ? prev.filter(id => id !== expenseId)
        : [...prev, expenseId]
    );
  };

  const handleBulkSubmit = () => {
    if (selectedExpenses.length === 0) {
      addToast('Please select expenses to submit', 'warning');
      return;
    }
    setDialogConfig({
      show: true,
      type: 'submit',
      error: ''
    });
  };

  const handleBulkDelete = () => {
    if (selectedExpenses.length === 0) {
      addToast('Please select expenses to delete', 'warning');
      return;
    }
    setDialogConfig({
      show: true,
      type: 'delete',
      error: ''
    });
  };

  const handleConfirmSubmit = async () => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user"));
      if (!storedUser || !storedUser.id) {
        addToast("User ID not found. Please login again.", "error");
        navigate("/login");
        return;
      }
  
      const formData = new FormData();
      formData.append("userId", storedUser.id);
      formData.append("status", "Pending");
  
      // Filter to only include draft expenses
      const selectedItems = expenses.filter((e) =>
        selectedExpenses.includes(e.id) && e.status.toLowerCase() === 'draft'
      );
      
      if (selectedItems.length === 0) {
        addToast("No draft expenses to submit", "warning");
        setDialogConfig({ show: false, type: null, error: "" });
        return;
      }
  
      // Prepare expenses with proper format for backend
      const preparedExpenses = selectedItems.map(exp => ({
        UserId: storedUser.id.toString(),
        Date: new Date(exp.date).toISOString(),
        Category: exp.category || "Uncategorized",
        Amount: Number(exp.amount) || 0,
        Description: exp.description || "",
        Status: "Pending", // Change status from Draft to Pending
        ReceiptUrl: exp.receiptUrl || null
      }));
      
      formData.append('expensesJson', JSON.stringify(preparedExpenses));
      
      // Log what we're sending to help with debugging
      console.log('Submitting to server:', { userId: storedUser.id, status: 'Pending', preparedExpenses });
  
      await expenseApi.submitExpense(formData);
  
      addToast("Expenses submitted successfully", "success");
      setSelectedExpenses([]);
      await fetchExpenses();
    } catch (err) {
      console.error("Error submitting expenses:", err);
      addToast(`Failed to submit expenses: ${err.message || "Unknown error"}`, "error");
    } finally {
      setDialogConfig({ show: false, type: null, error: "" });
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await expenseApi.deleteBulk(selectedExpenses);
      addToast('Expenses deleted successfully', 'success');
      setSelectedExpenses([]);
      await fetchExpenses();
    } catch (err) {
      console.error('Error deleting expenses:', err);
      addToast('Failed to delete expenses', 'error');
    } finally {
      setDialogConfig({ show: false, type: null, error: '' });
    }
  };

  if (loading) {
    return (
      <div className="container py-5">
        <SkeletonLoader.Card />
        {[1, 2].map((i) => (
          <div key={i} className="mb-4">
            <SkeletonLoader.Table rows={3} columns={5} />
          </div>
        ))}
      </div>
    );
  }

  if (!user) {
    return <div className="text-center py-4">Loading...</div>;
  }

  if (error) {
    return (
      <div className="container py-4">
        <div className="alert alert-danger d-flex align-items-center" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          <div>{error}</div>
          <button 
            className="btn btn-outline-danger btn-sm ms-auto"
            onClick={fetchExpenses}
          >
            <i className="bi bi-arrow-clockwise me-1"></i>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const dialogProps = dialogConfig.type === 'submit' ? {
    title: 'Submit Expenses',
    message: `Are you sure you want to submit ${selectedExpenses.length} selected expense(s)?`,
    type: 'warning',
    confirmLabel: 'Submit',
    onConfirm: handleConfirmSubmit
  } : {
    title: 'Delete Expenses',
    message: `Are you sure you want to delete ${selectedExpenses.length} selected expense(s)? This action cannot be undone.`,
    type: 'error',
    confirmLabel: 'Delete',
    onConfirm: handleConfirmDelete
  };

  // Common dashboard wrapper that will be used by all role dashboards
  const DashboardWrapper = ({ children, pageTitle }) => (
    <div 
      className="min-vh-100 position-relative"
      style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        overflow: 'hidden'
      }}
    >
      {/* Animated background elements */}
      <div className="position-absolute w-100 h-100" style={{ 
        background: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.03"%3E%3Ccircle cx="30" cy="30" r="4"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
        zIndex: 1
      }} />
      
      {/* Floating shapes */}
      <motion.div 
        className="position-absolute"
        style={{ 
          width: '200px', 
          height: '200px', 
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%)',
          borderRadius: '50%',
          top: '5%',
          right: '10%',
          zIndex: 1
        }}
        animate={{ 
          y: [0, -20, 0],
          scale: [1, 1.1, 1]
        }}
        transition={{ 
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      <div className="container-fluid position-relative py-4" style={{ zIndex: 2 }}>
        {/* Header */}
        <motion.div 
          className="mb-4"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div 
            className="card border-0 shadow-lg"
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}
          >
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center">
                <div className="d-flex align-items-center">
                  <motion.div 
                    className="me-4 p-3 rounded-circle d-flex align-items-center justify-content-center"
                    style={{ 
                      background: getRoleGradient(user?.role),
                      width: '60px',
                      height: '60px',
                      boxShadow: '0 8px 25px rgba(79, 172, 254, 0.3)'
                    }}
                    animate={{ 
                      rotate: [0, 360],
                      scale: [1, 1.05, 1]
                    }}
                    transition={{ 
                      duration: 10,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  >
                    {user?.role === "Employee" && <i className="bi bi-person-workspace text-white fs-4"></i>}
                    {user?.role === "Manager" && <i className="bi bi-briefcase-fill text-white fs-4"></i>}
                    {user?.role === "Finance" && <i className="bi bi-cash-coin text-white fs-4"></i>}
                  </motion.div>
                  <div>
                    <motion.h2 
                      className="mb-1 fw-bold"
                      style={{ color: '#2c2c54' }}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.2 }}
                    >
                      {pageTitle}
                    </motion.h2>
                    <motion.p 
                      className="text-muted mb-0"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.5, delay: 0.3 }}
                    >
                      Welcome back, <span className="fw-semibold">{user?.name}</span>
                    </motion.p>
                  </div>
                </div>
                <motion.div
                  className="d-flex align-items-center gap-3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                >
                  <span 
                    className="badge px-4 py-2 fs-6"
                    style={{ 
                      background: getRoleGradient(user?.role),
                      color: 'white',
                      borderRadius: '25px',
                      fontWeight: '600',
                      boxShadow: '0 4px 15px rgba(79, 172, 254, 0.3)'
                    }}
                  >
                    <i className="bi bi-star-fill me-2"></i>
                    {user?.role}
                  </span>
                  <div className="text-muted small">
                    {new Date().toLocaleDateString('en-US', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Content */}
        <motion.div 
          className="dashboard-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          {children}
        </motion.div>

        {/* Footer */}
        <motion.div 
          className="mt-5 py-4 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 1 }}
        >
          <div 
            className="card border-0 shadow-lg mx-auto"
            style={{ 
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(20px)',
              borderRadius: '15px',
              maxWidth: '400px'
            }}
          >
            <div className="card-body py-3">
              <p className="mb-1 text-muted small">© {new Date().getFullYear()} Xpensify. All rights reserved.</p>
              <div className="d-flex justify-content-center gap-3">
                <a href="#" className="text-muted small text-decoration-none">Help</a>
                <a href="#" className="text-muted small text-decoration-none">Privacy</a>
                <a href="#" className="text-muted small text-decoration-none">Terms</a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );

  // Helper function to get role-specific gradients
  const getRoleGradient = (role) => {
    switch (role) {
      case 'Employee':
        return 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';
      case 'Manager':
        return 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';
      case 'Finance':
        return 'linear-gradient(135deg, #00d4aa 0%, #a8edea 100%)';
      default:
        return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
  };

  // Employee Dashboard
  const EmployeeDashboard = () => (
    <DashboardWrapper pageTitle="Employee Dashboard">
      <motion.div
        className="row g-4 mb-5"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {/* Stats Cards */}
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(79, 172, 254, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(79, 172, 254, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(79, 172, 254, 0.3)'
                  }}
                >
                  <i className="bi bi-file-earmark-text text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Total Expenses</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>{expenses.length}</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(79, 172, 254, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 1.5, delay: 0.5 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-trending-up text-success me-1"></i>
                All expense requests tracked
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, 10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-graph-up fs-1" style={{ color: '#4facfe' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
        
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(0, 212, 170, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(0, 212, 170, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #00d4aa 0%, #a8edea 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(0, 212, 170, 0.3)'
                  }}
                >
                  <i className="bi bi-currency-rupee text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Total Amount</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>₹{expenses && expenses.length > 0 ? expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0).toLocaleString() : '0'}</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(0, 212, 170, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #00d4aa 0%, #a8edea 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 1.5, delay: 0.7 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-cash-stack text-success me-1"></i>
                Total expenses submitted
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-cash-stack fs-1" style={{ color: '#00d4aa' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
        
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(240, 147, 251, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(240, 147, 251, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(240, 147, 251, 0.3)'
                  }}
                >
                  <i className="bi bi-hourglass-split text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Pending</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>{expenses.filter(e => e.status === "Pending").length}</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(240, 147, 251, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ 
                    width: `${expenses.filter(e => e.status === "Pending").length / (expenses.length || 1) * 100}%`
                  }}
                  transition={{ duration: 1.5, delay: 0.9 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-clock-history text-warning me-1"></i>
                Awaiting approval
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, 15, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-clock-history fs-1" style={{ color: '#f093fb' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <motion.div 
        className="row g-4 mb-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
      >
        <div className="col-12">
          <div 
            className="card border-0 shadow-lg"
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)'
            }}
          >
            <div className="card-body p-4">
              <div className="d-flex justify-content-center gap-4 flex-wrap">
                <motion.button 
                  className="btn px-5 py-3 d-flex align-items-center fw-semibold"
                  style={{ 
                    background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                    color: 'white',
                    borderRadius: '15px',
                    boxShadow: '0 8px 25px rgba(79, 172, 254, 0.3)',
                    border: 'none',
                    fontSize: '1.1rem'
                  }}
                  onClick={() => navigate("/submit-expense")}
                  whileHover={{ 
                    scale: 1.05, 
                    y: -2,
                    boxShadow: '0 12px 35px rgba(79, 172, 254, 0.4)',
                    transition: { duration: 0.2 } 
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  <i className="bi bi-plus-circle-fill me-2 fs-5"></i>
                  Submit New Expense
                </motion.button>
                
                <motion.button 
                  className="btn px-5 py-3 d-flex align-items-center fw-semibold"
                  style={{ 
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    color: 'white',
                    borderRadius: '15px',
                    boxShadow: '0 8px 25px rgba(240, 147, 251, 0.3)',
                    border: 'none',
                    fontSize: '1.1rem'
                  }}
                  onClick={() => navigate("/request-tracker")}
                  whileHover={{ 
                    scale: 1.05, 
                    y: -2,
                    boxShadow: '0 12px 35px rgba(240, 147, 251, 0.4)',
                    transition: { duration: 0.2 } 
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  <i className="bi bi-graph-up me-2 fs-5"></i>
                  Track Requests
                </motion.button>
              </div>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f8f9fa, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(88, 103, 221, 0.1)'
                }}>
                  <i className="bi bi-eye fs-4" style={{ color: '#5867dd' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">My Expenses</h5>
                  <p className="text-muted mb-0 small">Review all your submitted expense requests</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Track status and manage all your expense submissions in one place.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: 'white',
                  color: '#5867dd',
                  border: '1px solid #5867dd',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(88, 103, 221, 0.1)'
                }}
                onClick={() => navigate("/my-expenses")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(88, 103, 221, 0.2)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-list-ul me-2"></i>
                View My Expenses
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-receipt text-primary opacity-25" style={{ fontSize: '4rem' }}></i>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <motion.div 
        className="row g-4 mb-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
      >
        <div className="col-md-6">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f8f9fa, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(88, 103, 221, 0.1)'
                }}>
                  <i className="bi bi-plus-circle fs-4" style={{ color: '#5867dd' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">Submit New Expense</h5>
                  <p className="text-muted mb-0 small">Create and submit a new expense request</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Add receipts, categorize expenses, and submit for approval seamlessly.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: '#5867dd',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(88, 103, 221, 0.3)'
                }}
                onClick={() => navigate("/submit-expense")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(88, 103, 221, 0.4)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-plus-circle-fill me-2"></i>
                Submit New Expense
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-plus-circle text-primary opacity-25" style={{ fontSize: '4rem' }}></i>
            </motion.div>
          </motion.div>
        </div>
        
        <div className="col-md-6">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f8f9fa, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(52, 191, 163, 0.1)'
                }}>
                  <i className="bi bi-check-circle fs-4" style={{ color: '#34bfa3' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">Approved Expenses</h5>
                  <p className="text-muted mb-0 small">Review previously approved expense submissions</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Access historical data on all approved expenses and their current payment status.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: 'white',
                  color: '#34bfa3',
                  border: '1px solid #34bfa3',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(52, 191, 163, 0.1)'
                }}
                onClick={() => navigate("/approved-expenses")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(52, 191, 163, 0.2)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-check-circle me-2"></i>
                View Approved Expenses
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-check2-all text-success opacity-25" style={{ fontSize: '4rem' }}></i>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      <motion.div variants={fadeIn} initial="initial" animate="animate" className="mt-5">
        <div className="card border-0 rounded-3 shadow-sm overflow-hidden">
          <div className="card-header bg-white p-4 border-bottom">
            <div className="d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center">
                <div className="me-3 p-2 rounded-circle" style={{ background: 'rgba(88, 103, 221, 0.1)' }}>
                  <i className="bi bi-receipt" style={{ color: '#5867dd' }}></i>
                </div>
                <h5 className="mb-0 fw-semibold">My Expenses</h5>
              </div>
              <div className="d-flex gap-2">
                <motion.button
                  className="btn btn-sm d-flex align-items-center"
                  style={{ 
                    background: '#f7f8fa',
                    color: '#6c7293',
                    border: 'none',
                    borderRadius: '6px'
                  }}
                  onClick={fetchExpenses}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <i className="bi bi-arrow-clockwise me-1"></i>
                  Refresh
                </motion.button>
                {selectedExpenses.length > 0 && (
                  <>
                    <motion.button
                      className="btn btn-sm d-flex align-items-center"
                      style={{ 
                        background: '#5867dd',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px'
                      }}
                      onClick={handleBulkSubmit}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <i className="bi bi-send me-1"></i>
                      Submit ({selectedExpenses.length})
                    </motion.button>
                    <motion.button
                      className="btn btn-sm d-flex align-items-center"
                      style={{ 
                        background: '#fd397a',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px'
                      }}
                      onClick={handleBulkDelete}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <i className="bi bi-trash me-1"></i>
                      Delete
                    </motion.button>
                  </>
                )}
              </div>
            </div>
          </div>

          {expenses.length === 0 ? (
            <motion.div 
              className="card-body p-5 text-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="py-5">
                <motion.div 
                  className="mb-4 d-inline-block p-3 rounded-circle"
                  style={{ background: 'rgba(88, 103, 221, 0.1)' }}
                  variants={pulseAnimation}
                  animate="animate"
                >
                  <i className="bi bi-inbox text-primary" style={{ fontSize: '3rem' }}></i>
                </motion.div>
                <h5 className="fw-semibold mb-2">No Expenses Found</h5>
                <p className="text-muted mb-4">You haven't created any expenses yet. Start by submitting a new expense.</p>
                <button 
                  className="btn px-4 py-2"
                  style={{ 
                    background: 'linear-gradient(135deg, #5867dd, #4d5ce0)',
                    color: 'white',
                    borderRadius: '8px',
                    boxShadow: '0 4px 10px rgba(88, 103, 221, 0.3)',
                    border: 'none'
                  }}
                  onClick={() => navigate("/submit-expense")}
                >
                  <i className="bi bi-plus-circle me-2"></i>
                  Submit First Expense
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr className="bg-light">
                    <th className="ps-4 py-3">
                      <div className="form-check">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={selectedExpenses.length === expenses.filter(e => e.status.toLowerCase() === 'draft').length && expenses.some(e => e.status.toLowerCase() === 'draft')}
                          onChange={handleSelectAll}
                        />
                      </div>
                    </th>
                    <th className="py-3">Date</th>
                    <th className="py-3">Category</th>
                    <th className="py-3">Description</th>
                    <th className="py-3">Amount</th>
                    <th className="py-3">Status</th>
                    <th className="pe-4 py-3">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense, index) => (
                    <motion.tr 
                      key={expense.id} 
                      className="border-top"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      style={{ backgroundColor: selectedExpenses.includes(expense.id) ? 'rgba(88, 103, 221, 0.05)' : 'transparent' }}
                    >
                      <td className="ps-4 py-3">
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={selectedExpenses.includes(expense.id)}
                            onChange={() => handleSelectExpense(expense.id, expense.status)}
                            disabled={expense.status.toLowerCase() !== 'draft'} 
                          />
                        </div>
                      </td>
                      <td className="py-3">{new Date(expense.date).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      })}</td>
                      <td className="py-3">
                        <span className="badge bg-primary text-light px-3 py-2">
                          {expense.category}
                        </span>
                      </td>
                      <td className="py-3 text-truncate" style={{ maxWidth: '200px' }}>{expense.description}</td>
                      <td className="py-3 fw-semibold">₹{expense.amount.toLocaleString()}</td>
                      <td className="py-3">
                        <span className={`badge px-3 py-2 ${
                          expense.status === 'Approved' ? 'bg-success text-light' :
                          expense.status === 'Rejected' ? 'bg-danger text-light' :
                          expense.status === 'Pending' ? 'bg-secondary text-light' :
                          'bg-light text-dark'
                        }`}>
                          {expense.status === 'Approved' && <i className="bi bi-check-circle-fill me-1"></i>}
                          {expense.status === 'Rejected' && <i className="bi bi-x-circle-fill me-1"></i>}
                          {expense.status === 'Pending' && <i className="bi bi-clock-fill me-1"></i>}
                          {expense.status === 'Draft' && <i className="bi bi-pencil-fill me-1"></i>}
                          {expense.status}
                        </span>
                      </td>
                      <td className="pe-4 py-3">
                        {expense.receiptUrl ? (
                          <a
                            href={`http://localhost:5240${expense.receiptUrl}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-sm px-3"
                            style={{
                              backgroundColor: 'rgba(88, 103, 221, 0.1)',
                              color: '#5867dd',
                              border: 'none',
                              borderRadius: '6px'
                            }}
                          >
                            <i className="bi bi-file-earmark-text me-1"></i>
                            View
                          </a>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.div>
    </DashboardWrapper>
  );

  // Manager Dashboard
  const ManagerDashboard = () => (
    <DashboardWrapper pageTitle="Manager Dashboard">
      <motion.div
        className="row g-4 mb-5"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {/* Stats Cards */}
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(240, 147, 251, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(240, 147, 251, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(240, 147, 251, 0.3)'
                  }}
                >
                  <i className="bi bi-clipboard-check text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Team Requests</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>12</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(240, 147, 251, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: '75%' }}
                  transition={{ duration: 1.5, delay: 0.5 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-people text-info me-1"></i>
                Total team expense requests
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, 10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-people fs-1" style={{ color: '#f093fb' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
        
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(108, 117, 125, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(108, 117, 125, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #6c757d 0%, #5a6268 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(108, 117, 125, 0.3)'
                  }}
                >
                  <i className="bi bi-hourglass-split text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Pending Review</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>5</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(108, 117, 125, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #6c757d 0%, #5a6268 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: '40%' }}
                  transition={{ duration: 1.5, delay: 0.7 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-clock-history text-warning me-1"></i>
                Awaiting your approval
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-clock-history fs-1" style={{ color: '#6c757d' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
        
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(52, 191, 163, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(52, 191, 163, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #34bfa3 0%, #2ecc71 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(52, 191, 163, 0.3)'
                  }}
                >
                  <i className="bi bi-check-circle text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Approved</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>7</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(52, 191, 163, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #34bfa3 0%, #2ecc71 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: '60%' }}
                  transition={{ duration: 1.5, delay: 0.9 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-check-all text-success me-1"></i>
                Successfully approved
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, 15, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-check-all fs-1" style={{ color: '#34bfa3' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Action Cards */}
      <motion.div 
        className="row g-4 mb-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
      >
        <div className="col-md-6">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f8f9fa, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(108, 117, 125, 0.1)'
                }}>
                  <i className="bi bi-clipboard-data fs-4" style={{ color: '#6c757d' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">Pending Approvals</h5>
                  <p className="text-muted mb-0 small">Review expense submissions awaiting your approval</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Efficiently manage expense reimbursements for your team members with just a few clicks.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: 'linear-gradient(135deg, #6c757d, #5a6268)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(108, 117, 125, 0.3)'
                }}
                onClick={() => navigate("/pending-expenses")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(108, 117, 125, 0.4)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-clipboard-data me-2"></i>
                View Pending Expenses
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-hourglass-split text-warning opacity-25" style={{ fontSize: '4rem' }}></i>
            </motion.div>
          </motion.div>
        </div>

        <div className="col-md-6">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f8f9fa, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(52, 191, 163, 0.1)'
                }}>
                  <i className="bi bi-check-circle fs-4" style={{ color: '#34bfa3' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">Approved Expenses</h5>
                  <p className="text-muted mb-0 small">Review previously approved expense submissions</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Access historical data on all approved expenses and their current payment status.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: 'white',
                  color: '#34bfa3',
                  border: '1px solid #34bfa3',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(52, 191, 163, 0.1)'
                }}
                onClick={() => navigate("/approved-expenses")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(52, 191, 163, 0.2)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-check-circle me-2"></i>
                View Approved Expenses
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-check2-all text-success opacity-25" style={{ fontSize: '4rem' }}></i>
            </motion.div>
          </motion.div>
        </div>


      </motion.div>

      {/* Manager History Action Card */}
      <motion.div 
        className="row mb-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
      >
        <div className="col-12">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f8f9fa, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(220, 53, 69, 0.1)'
                }}>
                  <i className="bi bi-clock-history fs-4" style={{ color: '#dc3545' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">My Review History</h5>
                  <p className="text-muted mb-0 small">View expenses you've approved/rejected</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Review all expenses you've processed including approval and rejection history.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: 'white',
                  color: '#6c757d',
                  border: '1px solid #6c757d',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(108, 117, 125, 0.1)'
                }}
                onClick={() => navigate("/manager-history")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(108, 117, 125, 0.2)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-clock-history me-2"></i>
                View My History
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-journal-text text-secondary opacity-25" style={{ fontSize: '4rem' }}></i>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      <motion.div 
        className="mt-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="card border-0 rounded-3 shadow-sm">
          <div className="card-header bg-white p-4 border-bottom">
            <div className="d-flex align-items-center">
              <div className="p-2 rounded-circle me-3" style={{ background: 'rgba(88, 103, 221, 0.1)' }}>
                <i className="bi bi-people" style={{ color: '#5867dd' }}></i>
              </div>
              <h5 className="mb-0 fw-semibold">Team Expense Requests</h5>
            </div>
          </div>
          <div className="card-body">
            <ManagerRequests />
          </div>
        </div>
      </motion.div>
    </DashboardWrapper>
  );

  // Finance Dashboard
  const FinanceDashboard = () => (
    <DashboardWrapper pageTitle="Finance Dashboard">
      <motion.div
        className="row g-4 mb-5"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {/* Stats Cards */}
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(0, 212, 170, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(0, 212, 170, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #00d4aa 0%, #a8edea 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(0, 212, 170, 0.3)'
                  }}
                >
                  <i className="bi bi-cash-stack text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Total Approved</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>?85,420</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(0, 212, 170, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #00d4aa 0%, #a8edea 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: '85%' }}
                  transition={{ duration: 1.5, delay: 0.5 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-trending-up text-success me-1"></i>
                Ready for payment processing
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, 10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-cash-stack fs-1" style={{ color: '#00d4aa' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
        
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(52, 191, 163, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(52, 191, 163, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #34bfa3 0%, #2ecc71 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(52, 191, 163, 0.3)'
                  }}
                >
                  <i className="bi bi-file-earmark-check text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Processed</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>24</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(52, 191, 163, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #34bfa3 0%, #2ecc71 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: '70%' }}
                  transition={{ duration: 1.5, delay: 0.7 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-check-circle text-success me-1"></i>
                Expenses processed this month
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-file-earmark-check fs-1" style={{ color: '#34bfa3' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
        
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(20px)',
              borderRadius: '20px',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 25px rgba(255, 99, 132, 0.1)'
            }}
            variants={fadeIn}
            whileHover={{ 
              y: -8, 
              scale: 1.02,
              boxShadow: '0 12px 35px rgba(255, 99, 132, 0.2)',
              transition: { duration: 0.3 } 
            }}
          >
            <div className="card-body p-4 position-relative">
              <div className="d-flex align-items-center mb-4">
                <div 
                  className="me-3 p-3 rounded-circle d-flex align-items-center justify-content-center"
                  style={{ 
                    background: 'linear-gradient(135deg, #ff6384 0%, #ff4757 100%)',
                    width: '60px',
                    height: '60px',
                    boxShadow: '0 8px 25px rgba(255, 99, 132, 0.3)'
                  }}
                >
                  <i className="bi bi-clock-history text-white fs-4"></i>
                </div>
                <div>
                  <p className="text-muted mb-1 fw-medium">Pending</p>
                  <h2 className="fw-bold mb-0" style={{ color: '#2c2c54' }}>8</h2>
                </div>
              </div>
              <div 
                className="progress mb-3" 
                style={{ 
                  height: '8px', 
                  borderRadius: '10px',
                  backgroundColor: 'rgba(255, 99, 132, 0.1)'
                }}
              >
                <motion.div 
                  className="progress-bar" 
                  style={{ 
                    background: 'linear-gradient(135deg, #ff6384 0%, #ff4757 100%)',
                    borderRadius: '10px'
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: '30%' }}
                  transition={{ duration: 1.5, delay: 0.9 }}
                ></motion.div>
              </div>
              <p className="text-muted small mb-0">
                <i className="bi bi-exclamation-triangle text-warning me-1"></i>
                Requires immediate attention
              </p>
              
              {/* Background decoration */}
              <motion.div
                className="position-absolute" 
                style={{ top: '15px', right: '15px', opacity: 0.1 }}
                animate={{
                  rotate: [0, 15, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              >
                <i className="bi bi-clock-history fs-1" style={{ color: '#ff6384' }}></i>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Action Cards */}
      <motion.div 
        className="row g-4 mb-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.5 }}
      >
        <div className="col-md-8">
          <motion.div 
            className="card border-0" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f8f9fa, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={fadeIn}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(52, 191, 163, 0.1)'
                }}>
                  <i className="bi bi-cash-coin fs-4" style={{ color: '#34bfa3' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">Financial Overview</h5>
                  <p className="text-muted mb-0 small">Manage expense reimbursements and payments</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">
                Access the finance dashboard to process approved expenses, generate reports, and maintain financial records.
              </p>
              
              <div className="d-flex">
                <motion.button 
                  className="btn py-2 px-4"
                  style={{ 
                    background: 'linear-gradient(135deg, #34bfa3, #2ca58d)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    boxShadow: '0 4px 10px rgba(52, 191, 163, 0.3)'
                  }}
                  onClick={() => navigate("/finance-dashboard")}
                  whileHover={{ 
                    scale: 1.03, 
                    boxShadow: '0 6px 15px rgba(52, 191, 163, 0.4)'
                  }}
                  whileTap={{ scale: 0.98 }}
                >
                  <i className="bi bi-cash-coin me-2"></i>
                  Finance Dashboard
                </motion.button>
              </div>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-currency-exchange text-success opacity-25" style={{ fontSize: '4rem' }}></i>
            </motion.div>
          </motion.div>
        </div>

        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #5867dd, #4d5ce0)',
              boxShadow: '0 4px 12px rgba(88, 103, 221, 0.3)',
              overflow: 'hidden'
            }}
            variants={fadeIn}
          >
            <div className="card-body p-4">
              <div className="text-white mb-3">
                <i className="bi bi-piggy-bank fs-1"></i>
              </div>
              <h5 className="text-white mb-2">Quick Links</h5>
              <ul className="list-unstyled mt-4 mb-0">
                <li className="mb-3">
                  <a href="#" className="text-white-50 text-decoration-none d-flex align-items-center">
                    <i className="bi bi-file-earmark-spreadsheet me-2"></i>
                    Generate Reports
                  </a>
                </li>
                <li className="mb-3">
                  <a href="#" className="text-white-50 text-decoration-none d-flex align-items-center">
                    <i className="bi bi-graph-up me-2"></i>
                    Expense Analytics
                  </a>
                </li>
                <li>
                  <a href="#" className="text-white-50 text-decoration-none d-flex align-items-center">
                    <i className="bi bi-gear me-2"></i>
                    Finance Settings
                  </a>
                </li>
              </ul>
            </div>
            <div className="position-absolute" style={{
              bottom: '-20px',
              right: '-20px',
              width: '150px',
              height: '150px',
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.1)',
              zIndex: 0
            }}></div>
          </motion.div>
        </div>
      </motion.div>

      {/* Finance History Action Cards */}
      <motion.div 
        className="row g-4 mb-5"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.7 }}
      >
        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f0fff4, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(40, 167, 69, 0.1)'
                }}>
                  <i className="bi bi-check-circle fs-4" style={{ color: '#28a745' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">Approved Expenses</h5>
                  <p className="text-muted mb-0 small">View all approved expenses</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Review all expenses that have been approved by managers and are ready for processing.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: 'white',
                  color: '#28a745',
                  border: '1px solid #28a745',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(40, 167, 69, 0.1)'
                }}
                onClick={() => navigate("/approved-expenses")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(40, 167, 69, 0.2)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-check-circle me-2"></i>
                View Approved
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-check2-all text-success opacity-25" style={{ fontSize: '3rem' }}></i>
            </motion.div>
          </motion.div>
        </div>

        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #fff5f5, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(220, 53, 69, 0.1)'
                }}>
                  <i className="bi bi-x-circle fs-4" style={{ color: '#dc3545' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">Rejected Expenses</h5>
                  <p className="text-muted mb-0 small">View all rejected expenses</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Review all expenses that have been rejected by managers or finance team.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: 'white',
                  color: '#dc3545',
                  border: '1px solid #dc3545',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(220, 53, 69, 0.1)'
                }}
                onClick={() => navigate("/rejected-expenses")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(220, 53, 69, 0.2)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-x-circle me-2"></i>
                View Rejected
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-x-lg text-danger opacity-25" style={{ fontSize: '3rem' }}></i>
            </motion.div>
          </motion.div>
        </div>

        <div className="col-md-4">
          <motion.div 
            className="card border-0 h-100" 
            style={{ 
              borderRadius: '12px',
              background: 'linear-gradient(to right, #f0f8ff, #ffffff)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              overflow: 'hidden'
            }}
            variants={slideIn}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
          >
            <div className="card-body p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="p-3 rounded-circle me-3" style={{
                  background: 'rgba(0, 123, 255, 0.1)'
                }}>
                  <i className="bi bi-file-earmark-check fs-4" style={{ color: '#007bff' }}></i>
                </div>
                <div>
                  <h5 className="fw-semibold mb-1">Processed Payments</h5>
                  <p className="text-muted mb-0 small">View payment history</p>
                </div>
              </div>
              
              <p className="mb-4 text-muted">Review all expenses that have been processed for payment or rejected by finance.</p>
              
              <motion.button 
                className="btn w-100 py-2"
                style={{ 
                  background: 'white',
                  color: '#007bff',
                  border: '1px solid #007bff',
                  borderRadius: '8px',
                  boxShadow: '0 4px 10px rgba(0, 123, 255, 0.1)'
                }}
                onClick={() => navigate("/processed-payments")}
                whileHover={{ 
                  scale: 1.03, 
                  boxShadow: '0 6px 15px rgba(0, 123, 255, 0.2)'
                }}
                whileTap={{ scale: 0.98 }}
              >
                <i className="bi bi-file-earmark-check me-2"></i>
                View Processed
              </motion.button>
            </div>
            <motion.div
              className="position-absolute" 
              style={{ bottom: '20px', right: '20px' }}
              animate={{
                y: [0, -5, 0],
                opacity: [0.2, 0.3, 0.2],
                transition: { duration: 2, repeat: Infinity }
              }}
            >
              <i className="bi bi-credit-card text-primary opacity-25" style={{ fontSize: '3rem' }}></i>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      <motion.div variants={fadeIn} initial="initial" animate="animate" className="mt-5">
        <div className="card border-0 rounded-3 shadow-sm overflow-hidden">
          <div className="card-header bg-white p-4 border-bottom">
            <div className="d-flex justify-content-between align-items-center">
              <div className="d-flex align-items-center">
                <div className="me-3 p-2 rounded-circle" style={{ background: 'rgba(88, 103, 221, 0.1)' }}>
                  <i className="bi bi-receipt" style={{ color: '#5867dd' }}></i>
                </div>
                <h5 className="mb-0 fw-semibold">My Expenses</h5>
              </div>
              <div className="d-flex gap-2">
                <motion.button
                  className="btn btn-sm d-flex align-items-center"
                  style={{ 
                    background: '#f7f8fa',
                    color: '#6c7293',
                    border: 'none',
                    borderRadius: '6px'
                  }}
                  onClick={fetchExpenses}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <i className="bi bi-arrow-clockwise me-1"></i>
                  Refresh
                </motion.button>
                {selectedExpenses.length > 0 && (
                  <>
                    <motion.button
                      className="btn btn-sm d-flex align-items-center"
                      style={{ 
                        background: '#5867dd',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px'
                      }}
                      onClick={handleBulkSubmit}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <i className="bi bi-send me-1"></i>
                      Submit ({selectedExpenses.length})
                    </motion.button>
                    <motion.button
                      className="btn btn-sm d-flex align-items-center"
                      style={{ 
                        background: '#fd397a',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px'
                      }}
                      onClick={handleBulkDelete}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <i className="bi bi-trash me-1"></i>
                      Delete
                    </motion.button>
                  </>
                )}
              </div>
            </div>
          </div>

          {expenses.length === 0 ? (
            <motion.div 
              className="card-body p-5 text-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="py-5">
                <motion.div 
                  className="mb-4 d-inline-block p-3 rounded-circle"
                  style={{ background: 'rgba(88, 103, 221, 0.1)' }}
                  variants={pulseAnimation}
                  animate="animate"
                >
                  <i className="bi bi-inbox text-primary" style={{ fontSize: '3rem' }}></i>
                </motion.div>
                <h5 className="fw-semibold mb-2">No Expenses Found</h5>
                <p className="text-muted mb-4">You haven't created any expenses yet. Start by submitting a new expense.</p>
                <button 
                  className="btn px-4 py-2"
                  style={{ 
                    background: 'linear-gradient(135deg, #5867dd, #4d5ce0)',
                    color: 'white',
                    borderRadius: '8px',
                    boxShadow: '0 4px 10px rgba(88, 103, 221, 0.3)',
                    border: 'none'
                  }}
                  onClick={() => navigate("/submit-expense")}
                >
                  <i className="bi bi-plus-circle me-2"></i>
                  Submit First Expense
                </button>
              </div>
            </motion.div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr className="bg-light">
                    <th className="ps-4 py-3">
                      <div className="form-check">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={selectedExpenses.length === expenses.filter(e => e.status.toLowerCase() === 'draft').length && expenses.some(e => e.status.toLowerCase() === 'draft')}
                          onChange={handleSelectAll}
                        />
                      </div>
                    </th>
                    <th className="py-3">Date</th>
                    <th className="py-3">Category</th>
                    <th className="py-3">Description</th>
                    <th className="py-3">Amount</th>
                    <th className="py-3">Status</th>
                    <th className="pe-4 py-3">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense, index) => (
                    <motion.tr 
                      key={expense.id} 
                      className="border-top"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      style={{ backgroundColor: selectedExpenses.includes(expense.id) ? 'rgba(88, 103, 221, 0.05)' : 'transparent' }}
                    >
                      <td className="ps-4 py-3">
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={selectedExpenses.includes(expense.id)}
                            onChange={() => handleSelectExpense(expense.id, expense.status)}
                            disabled={expense.status.toLowerCase() !== 'draft'} 
                          />
                        </div>
                      </td>
                      <td className="py-3">{new Date(expense.date).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      })}</td>
                      <td className="py-3">
                        <span className="badge px-3 py-2" style={{
                          backgroundColor: 'rgba(88, 103, 221, 0.1)',
                          color: '#5867dd',
                          fontWeight: '500',
                          borderRadius: '6px'
                        }}>
                          {expense.category}
                        </span>
                      </td>
                      <td className="py-3 text-truncate" style={{ maxWidth: '200px' }}>{expense.description}</td>
                      <td className="py-3 fw-semibold">₹{expense.amount.toLocaleString()}</td>
                      <td className="py-3">
                        <span className="badge px-3 py-2" style={{
                          backgroundColor: 
                            expense.status === 'Approved' ? 'rgba(52, 191, 163, 0.1)' :
                            expense.status === 'Rejected' ? 'rgba(253, 57, 122, 0.1)' : 
                            expense.status === 'Pending' ? 'rgba(108, 117, 125, 0.15)' :
                            'rgba(108, 117, 125, 0.1)',
                          color: 
                            expense.status === 'Approved' ? '#34bfa3' :
                            expense.status === 'Rejected' ? '#fd397a' : 
                            expense.status === 'Pending' ? '#6c757d' :
                            '#6c7293',
                          fontWeight: '500',
                          borderRadius: '6px'
                        }}>
                          {expense.status === 'Approved' && <i className="bi bi-check-circle-fill me-1"></i>}
                          {expense.status === 'Rejected' && <i className="bi bi-x-circle-fill me-1"></i>}
                          {expense.status === 'Pending' && <i className="bi bi-clock-fill me-1"></i>}
                          {expense.status === 'Draft' && <i className="bi bi-pencil-fill me-1"></i>}
                          {expense.status}
                        </span>
                      </td>
                      <td className="pe-4 py-3">
                        {expense.receiptUrl ? (
                          <a
                            href={`http://localhost:5240${expense.receiptUrl}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-sm px-3"
                            style={{
                              backgroundColor: 'rgba(88, 103, 221, 0.1)',
                              color: '#5867dd',
                              border: 'none',
                              borderRadius: '6px'
                            }}
                          >
                            <i className="bi bi-file-earmark-text me-1"></i>
                            View
                          </a>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.div>
    </DashboardWrapper>
  );

  // Render the appropriate dashboard based on user role
  return (
    <Layout>
      <div className="container-fluid px-4 py-3">
        {user?.role === "Employee" ? (
          <EmployeeDashboard />
        ) : user?.role === "Manager" ? (
          <ManagerDashboard />
        ) : (
          <FinanceDashboard />
        )}

        <Dialog
          show={dialogConfig.show}
          {...dialogProps}
          onCancel={() => setDialogConfig({ show: false, type: null, error: '' })}
        />
      </div>
    </Layout>
  );
};

export default Dashboard;






