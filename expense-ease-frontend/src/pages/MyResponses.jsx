// src/pages/MyResponses.jsx
import React, { useState, useEffect } from 'react';
import { expenseApi } from '../config/api';
import { useToast } from '../context/ToastContext';
import Dialog from '../components/Dialog';
import Layout from '../components/Layout';
import LoadingSpinner from '../components/LoadingSpinner';
import SkeletonLoader from '../components/SkeletonLoader';

const MyResponses = () => {
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dialogConfig, setDialogConfig] = useState({
    show: false,
    expenseId: null,
    error: ''
  });
  
  const { addToast } = useToast();

  const fetchResponses = async () => {
    try {
      setLoading(true);
      const user = JSON.parse(localStorage.getItem('user'));
      const res = await expenseApi.getMyResponses(user.id);
      setResponses(res.data || []);
    } catch (err) {
      console.error('Error fetching responses:', err);
      setError('Failed to load responses. Please try again.');
      addToast('Failed to load responses', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResponses();
  }, []);

  const handleRevoke = (expenseId) => {
    setDialogConfig({
      show: true,
      expenseId,
      error: ''
    });
  };

  const handleConfirmRevoke = async (reason) => {
    if (!reason?.trim()) {
      setDialogConfig(prev => ({
        ...prev,
        error: 'Please provide a reason for revoking your decision'
      }));
      return;
    }

    try {
      await axios.put(`https://localhost:5240/api/Expense/revoke/${dialogConfig.expenseId}`, {
        comment: reason
      });
      
      addToast('Decision revoked successfully', 'success');
      await fetchResponses();
      setDialogConfig({ show: false, expenseId: null, error: '' });
    } catch (err) {
      console.error('Error revoking decision:', err);
      addToast('Failed to revoke decision', 'error');
    }
  };

  if (loading) {
    return (
      <div className="container py-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h4 className="mb-0">My Responses</h4>
        </div>
        <SkeletonLoader.Card />
        <SkeletonLoader.Table rows={3} columns={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-4">
        <div className="alert alert-danger d-flex align-items-center" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          <div>{error}</div>
          <button 
            className="btn btn-outline-danger btn-sm ms-auto"
            onClick={fetchResponses}
          >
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
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h4 className="text-primary mb-0">
            <i className="bi bi-check-circle me-2"></i>
            My Responses
          </h4>
          <button
            className="btn btn-outline-primary btn-sm"
            onClick={fetchResponses}
          >
            <i className="bi bi-arrow-clockwise me-1"></i>
            Refresh
          </button>
        </div>

        {responses.length === 0 ? (
          <div className="alert alert-info d-flex align-items-center">
            <i className="bi bi-info-circle-fill me-2"></i>
            <div>No responses found.</div>
          </div>
        ) : (
          <div className="card border-0 shadow-sm">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Date</th>
                    <th>Employee</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Comment</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  { responses.map((response) => (
                    <tr key={response.id}>
                      <td>{response.date ? new Date(response.date).toLocaleDateString() : 'N/A'}</td>
                      <td>{response.employeeName || 'Unknown'}</td>
                      <td>
                        <span className="badge bg-info">
                          {response.category || 'N/A'}
                        </span>
                      </td>
                      <td>â‚¹{response.amount.toLocaleString()}</td>
                      <td>{response.description || 'No description'}</td>
                      <td>
                        <span
                          className={`badge ${
                            response.status === "Approved"
                              ? "bg-success"
                              : response.status === "Rejected"
                              ? "bg-danger"
                              : "bg-warning"
                          }`}
                        >
                          {response.status}
                        </span>
                      </td>
                      <td>
                        <small className="text-muted">
                          {response.comment || "â€”"}
                        </small>
                      </td>
                      <td>
                        <button
                          className="btn btn-outline-warning btn-sm"
                          onClick={() => handleRevoke(response.id)}
                          disabled={response.status === "Revoked"}
                        >
                          <i className="bi bi-arrow-counterclockwise"></i>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Dialog
        show={dialogConfig.show}
        title="Revoke Decision"
        message="Please provide a reason for revoking your decision. This will reset the expense status to 'Pending'."
        type="warning"
        confirmLabel="Revoke"
        input
        inputLabel="Revocation Reason"
        inputPlaceholder="Enter the reason for revoking your decision..."
        inputError={dialogConfig.error}
        onConfirm={handleConfirmRevoke}
        onCancel={() => setDialogConfig({ show: false, expenseId: null, error: '' })}
      />
    </Layout>
  );
};

export default MyResponses;

