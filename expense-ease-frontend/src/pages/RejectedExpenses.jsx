// RejectedExpenses.jsx
import React, { useState, useEffect } from 'react';
import { expenseApi } from '../config/api';
import { useToast } from '../context/ToastContext';
import SkeletonLoader from '../components/SkeletonLoader';
import { motion } from 'framer-motion';
import Layout from '../components/Layout';

const RejectedExpenses = () => {
  const [rejectedExpenses, setRejectedExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedRequest, setExpandedRequest] = useState(null);
  const { addToast } = useToast();

  useEffect(() => {
    const fetchRejectedExpenses = async () => {
      try {
        setLoading(true);
        const res = await expenseApi.getRejectedExpenses();
        setRejectedExpenses(res.data || []);
      } catch (err) {
        console.error('Error fetching rejected expenses:', err);
        setError('Failed to load rejected expenses. Please try again.');
        addToast('Failed to load rejected expenses', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchRejectedExpenses();
  }, [addToast]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const toggleExpanded = (requestId) => {
    setExpandedRequest(expandedRequest === requestId ? null : requestId);
  };

  if (loading) {
    return (
      <Layout>
        <div className="container-fluid px-4">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h1 className="h3 mb-0 text-gray-800">Rejected Expenses</h1>
          </div>
          <SkeletonLoader />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="container-fluid px-4">
          <div className="alert alert-danger" role="alert">
            <h4 className="alert-heading">Error!</h4>
            <p>{error}</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container-fluid px-4">
      {/* Header */}
      <motion.div 
        className="d-flex justify-content-between align-items-center mb-4"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h1 className="h3 mb-0 text-gray-800">Rejected Expenses</h1>
          <p className="text-muted mb-0">View all expenses that have been rejected by managers</p>
        </div>
        <div className="d-flex align-items-center">
          <span className="badge bg-danger fs-6 px-3 py-2">
            {rejectedExpenses.length} Rejected Request{rejectedExpenses.length !== 1 ? 's' : ''}
          </span>
        </div>
      </motion.div>

      {/* Statistics */}
      <motion.div 
        className="row g-4 mb-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <div className="col-md-4">
          <div className="card border-0 bg-danger text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <div className="h4 mb-0">{rejectedExpenses.length}</div>
                  <div className="small">Total Rejected Requests</div>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-x-circle fs-2"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 bg-warning text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <div className="h4 mb-0">
                    {rejectedExpenses.reduce((sum, r) => sum + r.ExpenseCount, 0)}
                  </div>
                  <div className="small">Total Rejected Expenses</div>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-file-earmark-x fs-2"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 bg-info text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <div className="h4 mb-0">
                    {formatCurrency(rejectedExpenses.reduce((sum, r) => sum + r.TotalAmount, 0))}
                  </div>
                  <div className="small">Total Rejected Amount</div>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-currency-rupee fs-2"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Rejected Expenses List */}
      <motion.div 
        className="card border-0 shadow-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <div className="card-header bg-white py-3">
          <h5 className="mb-0">Rejected Expense Requests</h5>
        </div>
        <div className="card-body p-0">
          {rejectedExpenses.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-check-circle display-1 text-success"></i>
              <p className="text-muted mt-3">No rejected expenses found</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="bg-light">
                  <tr>
                    <th className="border-0 ps-3">Request ID</th>
                    <th className="border-0">Employee</th>
                    <th className="border-0">Manager</th>
                    <th className="border-0">Rejection Date</th>
                    <th className="border-0">Amount</th>
                    <th className="border-0">Expenses</th>
                    <th className="border-0">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rejectedExpenses.map((request, index) => (
                    <React.Fragment key={request.RequestId}>
                      <motion.tr 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                        className="border-bottom"
                      >
                        <td className="ps-3">
                          <span className="fw-semibold text-danger">#{request.RequestId}</span>
                        </td>
                        <td>
                          <div className="d-flex align-items-center">
                            <div className="avatar avatar-sm bg-secondary rounded-circle me-2">
                              <span className="text-white small">
                                {request.EmployeeName?.charAt(0) || 'U'}
                              </span>
                            </div>
                            <span>{request.EmployeeName || 'Unknown'}</span>
                          </div>
                        </td>
                        <td>
                          <div className="d-flex align-items-center">
                            <div className="avatar avatar-sm bg-primary rounded-circle me-2">
                              <span className="text-white small">
                                {request.ManagerName?.charAt(0) || 'M'}
                              </span>
                            </div>
                            <span>{request.ManagerName || 'Unknown'}</span>
                          </div>
                        </td>
                        <td>
                          <small className="text-muted">{formatDate(request.RejectionDate)}</small>
                        </td>
                        <td>
                          <span className="fw-semibold text-danger">{formatCurrency(request.TotalAmount)}</span>
                        </td>
                        <td>
                          <span className="badge bg-light text-dark">
                            {request.ExpenseCount} item{request.ExpenseCount !== 1 ? 's' : ''}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-danger me-2"
                            onClick={() => toggleExpanded(request.RequestId)}
                          >
                            <i className={`bi bi-chevron-${expandedRequest === request.RequestId ? 'up' : 'down'} me-1`}></i>
                            {expandedRequest === request.RequestId ? 'Hide' : 'Show'} Details
                          </button>
                        </td>
                      </motion.tr>
                      {expandedRequest === request.RequestId && (
                        <tr>
                          <td colSpan="7" className="p-0">
                            <motion.div 
                              className="bg-light p-4"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.3 }}
                            >
                              <h6 className="mb-3">Expense Details</h6>
                              <div className="row">
                                {request.Expenses?.map((expense, expIndex) => (
                                  <div key={expIndex} className="col-md-6 mb-3">
                                    <div className="card border-danger">
                                      <div className="card-body p-3">
                                        <div className="d-flex justify-content-between align-items-start mb-2">
                                          <h6 className="mb-0">{expense.Category}</h6>
                                          <span className="badge bg-danger">Rejected</span>
                                        </div>
                                        <p className="text-muted small mb-2">{expense.Description}</p>
                                        <div className="d-flex justify-content-between">
                                          <span className="fw-semibold text-danger">
                                            {formatCurrency(expense.Amount)}
                                          </span>
                                          <small className="text-muted">
                                            {formatDate(expense.Date)}
                                          </small>
                                        </div>
                                        {expense.Comment && (
                                          <div className="mt-2 p-2 bg-danger bg-opacity-10 rounded">
                                            <small className="text-danger">
                                              <i className="bi bi-chat-square-text me-1"></i>
                                              {expense.Comment}
                                            </small>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  </Layout>
  );
};

export default RejectedExpenses;
