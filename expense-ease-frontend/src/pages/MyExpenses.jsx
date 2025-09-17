//MyExpenses.jsx
import React, { useState, useEffect } from 'react';
import { expenseApi } from '../config/api';
import { useToast } from '../context/ToastContext';
import SkeletonLoader from '../components/SkeletonLoader';
import Layout from '../components/Layout';

const MyExpenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { addToast } = useToast();
  
  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        setLoading(true);
        const stored = JSON.parse(localStorage.getItem("user"));
        const userId = stored?.id;

        if (!userId) {
          throw new Error("User ID not found");
        }

        const res = await expenseApi.getUserExpenses(userId);
        setExpenses(res.data);
      } catch (err) {
        console.error('Error fetching expenses:', err);
        setError('Failed to load expenses. Please try again.');
        addToast('Failed to load expenses', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchExpenses();
  }, [addToast]);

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

  if (loading) {
    return (
      <Layout>
        <div className="container py-4">
          <h4 className="text-primary mb-3">My Expenses</h4>
          <SkeletonLoader.Table rows={5} columns={7} />
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="container py-4">
          <h4 className="text-primary mb-3">My Expenses</h4>
          <div className="alert alert-danger d-flex align-items-center" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            <div>{error}</div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container py-4">
      <h4 className="text-primary mb-4">My Expenses</h4>
      
      {expenses.length === 0 ? (
        <div className="alert alert-info d-flex align-items-center">
          <i className="bi bi-info-circle-fill me-2"></i>
          <div>No expense history found.</div>
        </div>
      ) : (
        <div className="card shadow-sm border-0">
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-hover">
                <thead className="table-light">
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Request ID</th>
                    <th>Comments/Feedback</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr key={expense.id} className={expense.status?.toLowerCase() === 'rejected' ? 'table-danger' : ''}>
                      <td>{new Date(expense.date).toLocaleDateString()}</td>
                      <td>{expense.category}</td>
                      <td>{expense.description}</td>
                      <td>₹{expense.amount.toLocaleString()}</td>
                      <td>
                        <span className={`badge ${getStatusBadgeClass(expense.status)}`}>
                          {expense.status}
                        </span>
                      </td>
                      <td>{expense.requestId || '—'}</td>
                      <td>
                        {expense.comment ? (
                          <div className={expense.status?.toLowerCase() === 'rejected' ? 'text-danger fw-bold' : ''}>
                            {expense.comment}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        {expense.receiptUrl ? (
                          <a
                            href={`http://localhost:5240${expense.receiptUrl}`}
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
          </div>
        </div>
      )}
    </div>
  </Layout>
  );
};

export default MyExpenses;
