// ProcessedPayments.jsx
import React, { useState, useEffect } from 'react';
import { expenseApi } from '../config/api';
import { useToast } from '../context/ToastContext';
import SkeletonLoader from '../components/SkeletonLoader';
import { motion } from 'framer-motion';
import Layout from '../components/Layout';

const ProcessedPayments = () => {
  const [processedPayments, setProcessedPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedRequest, setExpandedRequest] = useState(null);
  const [filters, setFilters] = useState({
    status: 'all', // all, completed, rejected
    dateRange: 'all' // all, thisMonth, lastMonth, lastQuarter
  });
  const { addToast } = useToast();

  useEffect(() => {
    const fetchProcessedPayments = async () => {
      try {
        setLoading(true);
        const res = await expenseApi.getProcessedPayments();
        setProcessedPayments(res.data || []);
      } catch (err) {
        console.error('Error fetching processed payments:', err);
        setError('Failed to load processed payments. Please try again.');
        addToast('Failed to load processed payments', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchProcessedPayments();
  }, [addToast]);

  // Filter data based on selected filters
  const filteredPayments = processedPayments.filter(payment => {
    // Status filter
    if (filters.status !== 'all' && payment.Status?.toLowerCase() !== filters.status) {
      return false;
    }

    // Date range filter
    if (filters.dateRange !== 'all') {
      const processingDate = new Date(payment.ProcessingDate);
      const now = new Date();
      
      switch (filters.dateRange) {
        case 'thisMonth':
          return processingDate.getMonth() === now.getMonth() && processingDate.getFullYear() === now.getFullYear();
        case 'lastMonth':
          const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          return processingDate.getMonth() === lastMonth.getMonth() && processingDate.getFullYear() === lastMonth.getFullYear();
        case 'lastQuarter':
          const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
          return processingDate >= threeMonthsAgo;
        default:
          return true;
      }
    }

    return true;
  });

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

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return <span className="badge bg-success">Completed</span>;
      case 'rejected':
        return <span className="badge bg-danger">Rejected</span>;
      default:
        return <span className="badge bg-secondary">{status}</span>;
    }
  };

  const toggleExpanded = (requestId) => {
    setExpandedRequest(expandedRequest === requestId ? null : requestId);
  };

  if (loading) {
    return (
      <Layout>
        <div className="container-fluid px-4">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h1 className="h3 mb-0 text-gray-800">Processed Payments</h1>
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
          <h1 className="h3 mb-0 text-gray-800">Processed Payments</h1>
          <p className="text-muted mb-0">View all payments that have been processed by finance team</p>
        </div>
        <div className="d-flex gap-2">
          <select 
            className="form-select form-select-sm"
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value})}
            style={{ width: 'auto' }}
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
          <select 
            className="form-select form-select-sm"
            value={filters.dateRange}
            onChange={(e) => setFilters({...filters, dateRange: e.target.value})}
            style={{ width: 'auto' }}
          >
            <option value="all">All Time</option>
            <option value="thisMonth">This Month</option>
            <option value="lastMonth">Last Month</option>
            <option value="lastQuarter">Last 3 Months</option>
          </select>
        </div>
      </motion.div>

      {/* Statistics */}
      <motion.div 
        className="row g-4 mb-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <div className="col-md-3">
          <div className="card border-0 bg-success text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <div className="h5 mb-0">
                    {processedPayments.filter(p => p.Status?.toLowerCase() === 'completed').length}
                  </div>
                  <div className="small">Completed Payments</div>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-check-circle fs-3"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card border-0 bg-danger text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <div className="h5 mb-0">
                    {processedPayments.filter(p => p.Status?.toLowerCase() === 'rejected').length}
                  </div>
                  <div className="small">Rejected Payments</div>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-x-circle fs-3"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card border-0 bg-primary text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <div className="h5 mb-0">{processedPayments.length}</div>
                  <div className="small">Total Processed</div>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-file-earmark-check fs-3"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-3">
          <div className="card border-0 bg-info text-white">
            <div className="card-body">
              <div className="d-flex justify-content-between">
                <div>
                  <div className="h5 mb-0">
                    {formatCurrency(
                      processedPayments
                        .filter(p => p.Status?.toLowerCase() === 'completed')
                        .reduce((sum, p) => sum + p.TotalAmount, 0)
                    )}
                  </div>
                  <div className="small">Total Paid Amount</div>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-currency-rupee fs-3"></i>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Processed Payments List */}
      <motion.div 
        className="card border-0 shadow-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <div className="card-header bg-white py-3">
          <h5 className="mb-0">Payment History ({filteredPayments.length} records)</h5>
        </div>
        <div className="card-body p-0">
          {filteredPayments.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-inbox display-1 text-muted"></i>
              <p className="text-muted mt-3">No processed payments found</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="bg-light">
                  <tr>
                    <th className="border-0 ps-3">Request ID</th>
                    <th className="border-0">Employee</th>
                    <th className="border-0">Processing Date</th>
                    <th className="border-0">Status</th>
                    <th className="border-0">Amount</th>
                    <th className="border-0">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.map((payment, index) => (
                    <React.Fragment key={payment.RequestId}>
                      <motion.tr 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                        className="border-bottom"
                      >
                        <td className="ps-3">
                          <span className="fw-semibold text-primary">#{payment.RequestId}</span>
                        </td>
                        <td>
                          <div className="d-flex align-items-center">
                            <div className="avatar avatar-sm bg-secondary rounded-circle me-2">
                              <span className="text-white small">
                                {payment.EmployeeName?.charAt(0) || 'U'}
                              </span>
                            </div>
                            <span>{payment.EmployeeName || 'Unknown'}</span>
                          </div>
                        </td>
                        <td>
                          <small className="text-muted">{formatDate(payment.ProcessingDate)}</small>
                        </td>
                        <td>{getStatusBadge(payment.Status)}</td>
                        <td>
                          <span className={`fw-semibold ${
                            payment.Status?.toLowerCase() === 'completed' ? 'text-success' : 'text-danger'
                          }`}>
                            {formatCurrency(payment.TotalAmount)}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline-primary me-2"
                            onClick={() => toggleExpanded(payment.RequestId)}
                          >
                            <i className={`bi bi-chevron-${expandedRequest === payment.RequestId ? 'up' : 'down'} me-1`}></i>
                            {expandedRequest === payment.RequestId ? 'Hide' : 'Show'} Details
                          </button>
                        </td>
                      </motion.tr>
                      {expandedRequest === payment.RequestId && (
                        <tr>
                          <td colSpan="6" className="p-0">
                            <motion.div 
                              className="bg-light p-4"
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.3 }}
                            >
                              <h6 className="mb-3">Expense Details</h6>
                              <div className="row">
                                {payment.Expenses?.map((expense, expIndex) => (
                                  <div key={expIndex} className="col-md-6 mb-3">
                                    <div className={`card border-${
                                      payment.Status?.toLowerCase() === 'completed' ? 'success' : 'danger'
                                    }`}>
                                      <div className="card-body p-3">
                                        <div className="d-flex justify-content-between align-items-start mb-2">
                                          <h6 className="mb-0">{expense.Category}</h6>
                                          {getStatusBadge(expense.Status)}
                                        </div>
                                        <p className="text-muted small mb-2">{expense.Description}</p>
                                        <div className="d-flex justify-content-between">
                                          <span className={`fw-semibold ${
                                            payment.Status?.toLowerCase() === 'completed' ? 'text-success' : 'text-danger'
                                          }`}>
                                            {formatCurrency(expense.Amount)}
                                          </span>
                                          <small className="text-muted">
                                            {formatDate(expense.Date)}
                                          </small>
                                        </div>
                                        {expense.Comment && (
                                          <div className={`mt-2 p-2 bg-${
                                            payment.Status?.toLowerCase() === 'completed' ? 'success' : 'danger'
                                          } bg-opacity-10 rounded`}>
                                            <small className={`text-${
                                              payment.Status?.toLowerCase() === 'completed' ? 'success' : 'danger'
                                            }`}>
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

export default ProcessedPayments;
