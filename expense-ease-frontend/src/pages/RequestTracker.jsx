//RequestTracker.jsx
import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import Dialog from '../components/Dialog';
import Layout from '../components/Layout';
import SkeletonLoader from '../components/SkeletonLoader';
import { expenseApi } from '../config/api';

const RequestTracker = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dialogConfig, setDialogConfig] = useState({ show: false, requestId: null, title: '', message: '' });
  const [expanded, setExpanded] = useState(null);
  const { addToast } = useToast();

  const getStatusBadgeClass = (status) => {
    switch (status?.toLowerCase()) {
      case "approved": return "bg-success";
      case "rejected": return "bg-danger";
      case "pending": return "bg-secondary";
      case "submitted": return "bg-info";
      case "draft": return "bg-secondary";
      default: return "bg-secondary";
    }
  };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const stored = JSON.parse(localStorage.getItem("user"));
      const userId = stored?.id;

      if (!userId) {
        throw new Error("User ID not found");
      }

      const res = await expenseApi.getMyRequests(userId);
      console.log("API Response:", res);
      setRequests(res.data);
    } catch (err) {
      console.error('Error fetching requests:', err);
      setError('Failed to load requests. Please try again.');
      addToast('Failed to load requests', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const toggleExpand = (id) => {
    setExpanded(prev => (prev === id ? null : id));
  };

  // Function to handle submitting a draft expense
  const handleSubmitDraft = async (requestId) => {
    try {
      const request = requests.find(r => r.requestId === requestId || r.id === requestId);
      const expensesToSubmit = request?.expenses;
      
      if (!expensesToSubmit || expensesToSubmit.length === 0) {
        addToast('No expenses found to submit', 'error');
        return;
      }

      const userId = JSON.parse(localStorage.getItem("user"))?.id;
      if (!userId) {
        addToast('User information not found', 'error');
        return;
      }
      
      // Prepare expenses with "Submitted" status, not "Pending"
      const preparedExpenses = expensesToSubmit.map(exp => {
        const expDate = exp.date ? new Date(exp.date) : new Date();
        
        return {
          UserId: userId.toString(),
          Date: expDate.toISOString(),
          Category: exp.category || "Uncategorized",
          Amount: Number(exp.amount) || 0,
          Description: exp.description || "",
          Status: "Submitted", // Use "Submitted" status instead of "Pending"
          ReceiptUrl: exp.receiptUrl || null
        };
      });
      
      const formData = new FormData();
      formData.append('userId', userId);
      formData.append('status', 'Submitted'); // Set status to "Submitted"
      formData.append('expensesJson', JSON.stringify(preparedExpenses));
      
      console.log('Sending to server:', { userId, status: 'Submitted', preparedExpenses });
      
      await expenseApi.submitExpense(formData);
      addToast('Draft expenses submitted successfully for funding', 'success');
      
      // Remove the submitted request from the local state
      setRequests(prev => prev.filter(r => (r.requestId || r.id) !== requestId));
      
      // Refresh data
      await fetchRequests();
    } catch (err) {
      console.error('Error submitting draft expenses:', err);
      addToast(`Failed to submit expenses: ${err.message || 'Unknown error'}`, 'error');
    }
  };

  // Handle delete for any request (draft or pending)
  const handleDeleteRequest = (requestId, status) => {
    setDialogConfig({ 
      show: true, 
      requestId: requestId,
      title: `Delete ${status} Request`,
      message: `Are you sure you want to delete this ${status.toLowerCase()} request? This action cannot be undone.`
    });
  };

  // Confirm delete for any request type
  const handleConfirmDeleteRequest = async () => {
    try {
      const request = requests.find(r => r.requestId === dialogConfig.requestId || r.id === dialogConfig.requestId);
      if (!request) {
        addToast('Request not found', 'error');
        setDialogConfig({ show: false, requestId: null, title: '', message: '' });
        return;
      }
      
      // Get all expense IDs from the request
      const expenseIds = request.expenses.map(e => e.id);
      
      // Delete all expenses in the request
      await expenseApi.deleteBulk(expenseIds);
      addToast('Request deleted successfully', 'success');
      
      // Remove the deleted request from the local state
      setRequests(prev => prev.filter(r => (r.requestId || r.id) !== dialogConfig.requestId));
      
      // Refresh data
      await fetchRequests();
    } catch (err) {
      console.error('Error deleting request:', err);
      addToast('Failed to delete request', 'error');
    } finally {
      setDialogConfig({ show: false, requestId: null, title: '', message: '' });
    }
  };

  if (loading) {
    return (
      <div className="container py-4">
        <h4 className="text-primary mb-3">My Expense Requests</h4>
        <SkeletonLoader.Card />
        <SkeletonLoader.Table rows={3} columns={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-4">
        <div className="alert alert-danger d-flex align-items-center" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          <div>{error}</div>
          <button className="btn btn-outline-danger btn-sm ms-auto" onClick={fetchRequests}>
            <i className="bi bi-arrow-clockwise me-1"></i>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <div className="container py-4">
        <h4 className="text-primary mb-4">My Expense Requests</h4>
        {requests.length === 0 ? (
          <div className="alert alert-info d-flex align-items-center">
            <i className="bi bi-info-circle-fill me-2"></i>
            <div>No expense requests found.</div>
          </div>
        ) : (
          <div className="row g-4">
            {requests.map((r) => (
              <div key={r.requestId || r.id} className="col-12">
                <div className="card shadow-sm border-0">
                  <div className="card-body">
                    <h6 className="fw-bold">Request ID: {r.requestId || r.id}</h6>
                    <p className="mb-1">Date: {new Date(r.submissionDate || r.date).toLocaleDateString()}</p>
                    <p className="mb-1">Status: <span className={`badge ${getStatusBadgeClass(r.status)}`}>{r.status}</span></p>
                    <p className="mb-2">Total Amount: ₹{(r.totalAmount || r.amount)?.toLocaleString?.() || '—'}</p>
                    <div className="d-flex">
                      <button className="btn btn-outline-primary btn-sm" onClick={() => toggleExpand(r.requestId || r.id)}>
                        <i className={`bi bi-chevron-${expanded === (r.requestId || r.id) ? 'up' : 'down'} me-1`}></i>
                        {expanded === (r.requestId || r.id) ? 'Hide' : 'View'} Expenses
                      </button>
                      {r.status?.toLowerCase() === 'draft' && (
                        <button
                          className="btn btn-success btn-sm ms-2"
                          onClick={() => handleSubmitDraft(r.requestId || r.id)}
                        >
                          <i className="bi bi-send me-1"></i> Submit Draft
                        </button>
                      )}
                      {['draft', 'pending'].includes(r.status?.toLowerCase()) && (
                        <button
                          className="btn btn-danger btn-sm ms-2"
                          onClick={() => handleDeleteRequest(r.requestId || r.id, r.status)}
                        >
                          <i className="bi bi-trash me-1"></i> Delete
                        </button>
                      )}
                    </div>
                    {expanded === (r.requestId || r.id) && r.expenses && (
                      <div className="mt-3">
                        <div className="table-responsive">
                          <table className="table table-bordered">
                            <thead className="table-light">
                              <tr>
                                <th>Date</th>
                                <th>Category</th>
                                <th>Description</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Comment</th>
                                <th>Proof</th>
                              </tr>
                            </thead>
                            <tbody>
                              {r.expenses.map((e) => (
                                <tr key={e.id}>
                                  <td>{new Date(e.date).toLocaleDateString()}</td>
                                  <td>{e.category}</td>
                                  <td>{e.description}</td>
                                  <td>₹{e.amount.toLocaleString()}</td>
                                  <td>
                                    <span className={`badge ${getStatusBadgeClass(e.status)}`}>
                                      {e.status}
                                    </span>
                                  </td>
                                  <td>
                                    {e.managerComment ? (
                                      <div className="comment-container">
                                        {e.managerComment.includes('[') ? (
                                          <>
                                            <div className="manager-info mb-2">
                                              <strong className="d-block text-primary">
                                                <i className="bi bi-person-check me-1"></i>
                                                {e.managerComment.substring(
                                                  e.managerComment.indexOf('[') + 1, 
                                                  e.managerComment.indexOf(']')
                                                )}
                                              </strong>
                                            </div>
                                            <div className="manager-comment">
                                              {e.managerComment.substring(e.managerComment.indexOf(']') + 1)}
                                            </div>
                                          </>
                                        ) : (
                                          <div className="manager-comment">
                                            {e.managerComment}
                                          </div>
                                        )}
                                        {e.status.toLowerCase() === 'rejected' && (
                                          <div className="text-danger small mt-1">
                                            <i className="bi bi-exclamation-circle me-1"></i>
                                            See rejection reason above
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-muted">No comments</span>
                                    )}
                                  </td>
                                  <td>
                                    {e.receiptUrl ? (
                                      <a
                                        href={`http://localhost:5240${e.receiptUrl}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="btn btn-sm btn-link"
                                      >
                                        View
                                      </a>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {r.status?.toLowerCase() === 'draft' && (
                          <button
                            className="btn btn-success btn-sm mt-2"
                            onClick={() => handleSubmitDraft(r.requestId || r.id)}
                          >
                            Submit Draft
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog
        show={dialogConfig.show}
        title={dialogConfig.title}
        message={dialogConfig.message}
        type="error"
        confirmLabel="Delete"
        onConfirm={handleConfirmDeleteRequest}
        onCancel={() => setDialogConfig({ show: false, requestId: null, title: '', message: '' })}
      />
    </Layout>
  );
};

export default RequestTracker;
