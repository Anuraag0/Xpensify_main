import React, { useEffect, useState } from 'react';
import { getFullUrl } from '../config/api';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Pie, Doughnut } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const RequestReviewModal = ({ request, show, onClose, onApprove, onReject, onSendBack, onApproveAll }) => {
  const [categoryData, setCategoryData] = useState(null);
  const [statusData, setStatusData] = useState(null);

  useEffect(() => {
    if (request && request.expenses && request.expenses.length > 0) {
      // Process expense data for charts
      processExpenseData(request.expenses);
    }
  }, [request]);

  const processExpenseData = (expenses) => {
    // Process category distribution
    const categories = {};
    expenses.forEach(exp => {
      categories[exp.category] = (categories[exp.category] || 0) + exp.amount;
    });
    
    // Process status distribution
    const statuses = {};
    expenses.forEach(exp => {
      statuses[exp.status] = (statuses[exp.status] || 0) + 1;
    });
    
    // Prepare chart data for categories
    const categoryChartData = {
      labels: Object.keys(categories),
      datasets: [
        {
          label: 'Amount by Category',
          data: Object.values(categories),
          backgroundColor: [
            'rgba(255, 99, 132, 0.6)',
            'rgba(54, 162, 235, 0.6)',
            'rgba(255, 206, 86, 0.6)',
            'rgba(75, 192, 192, 0.6)',
            'rgba(153, 102, 255, 0.6)',
            'rgba(255, 159, 64, 0.6)',
          ],
          borderColor: [
            'rgba(255, 99, 132, 1)',
            'rgba(54, 162, 235, 1)',
            'rgba(255, 206, 86, 1)',
            'rgba(75, 192, 192, 1)',
            'rgba(153, 102, 255, 1)',
            'rgba(255, 159, 64, 1)',
          ],
          borderWidth: 1,
        }
      ]
    };
    
    // Prepare chart data for statuses
    const statusChartData = {
      labels: Object.keys(statuses),
      datasets: [
        {
          label: 'Expense Status',
          data: Object.values(statuses),
          backgroundColor: [
            'rgba(255, 206, 86, 0.6)', // Pending/Submitted
            'rgba(75, 192, 192, 0.6)',  // Approved
            'rgba(255, 99, 132, 0.6)',  // Rejected
            'rgba(153, 102, 255, 0.6)', // Other
          ],
          borderColor: [
            'rgba(255, 206, 86, 1)',
            'rgba(75, 192, 192, 1)',
            'rgba(255, 99, 132, 1)',
            'rgba(153, 102, 255, 1)',
          ],
          borderWidth: 1,
        }
      ]
    };
    
    setCategoryData(categoryChartData);
    setStatusData(statusChartData);
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          boxWidth: 12,
          font: {
            size: 11
          }
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            let label = context.label || '';
            if (label) {
              label += ': ';
            }
            if (context.parsed !== undefined) {
              if (context.dataset.label === 'Amount by Category') {
                label += '₹' + context.parsed.toLocaleString();
              } else {
                label += context.parsed;
              }
            }
            return label;
          }
        }
      }
    }
  };

  if (!show || !request) return null;

  const handleApproveAll = () => {
    onApproveAll();
    onClose();
  };

  return (
  <div className="modal show d-block" tabIndex="-1" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 10000 }}>
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Detailed Review - Request {request.requestId?.substring(0, 8)}...</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            <div className="mb-4">
              <h6 className="text-muted mb-2">Request Details</h6>
              <div className="row g-3">
                <div className="col-md-4">
                  <div className="mb-2">
                    <small className="text-muted d-block">Employee:</small>
                    <strong>{request.employeeName}</strong>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="mb-2">
                    <small className="text-muted d-block">Submission Date:</small>
                    <strong>{new Date(request.submissionDate).toLocaleDateString()}</strong>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="mb-2">
                    <small className="text-muted d-block">Total Amount:</small>
                    <strong>₹{request.totalAmount?.toLocaleString()}</strong>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="mb-2">
                    <small className="text-muted d-block">Status Summary:</small>
                    <div>
                      {request.statusSummary?.map(status => (
                        <span 
                          key={status}
                          className={`badge ${
                            status === "Approved" ? "bg-success" : 
                            status === "Rejected" ? "bg-danger" : 
                            status === "Submitted" ? "bg-secondary" :
                            status === "Returned" ? "bg-info" :
                            "bg-secondary"
                          } me-1`}
                        >
                          {status === "Submitted" ? "Pending" : status}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Expense Charts */}
            <h6 className="text-muted mb-3">Expense Analytics</h6>
            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <div className="card border-0 shadow-sm">
                  <div className="card-body">
                    <h6 className="card-title">Category Distribution</h6>
                    <div style={{ height: '220px', position: 'relative' }}>
                      {categoryData && (
                        <Doughnut data={categoryData} options={chartOptions} />
                      )}
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="col-md-6">
                <div className="card border-0 shadow-sm">
                  <div className="card-body">
                    <h6 className="card-title">Status Overview</h6>
                    <div style={{ height: '220px', position: 'relative' }}>
                      {statusData && (
                        <Pie data={statusData} options={chartOptions} />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Comment</th>
                    <th>Proof</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {request.expenses?.map(expense => (
                    <tr key={expense.id}>
                      <td>{new Date(expense.date).toLocaleDateString()}</td>
                      <td><span className="badge bg-info">{expense.category}</span></td>
                      <td>{expense.description}</td>
                      <td>₹{(expense.amount ? expense.amount.toLocaleString() : "0")}</td>
                      <td>
                        <span className={`badge ${
                          expense.status === "Submitted" ? "bg-secondary" : 
                          expense.status === "Approved" ? "bg-success" : 
                          expense.status === "Rejected" ? "bg-danger" : 
                          expense.status === "Returned" ? "bg-info" :
                          "bg-secondary"
                        }`}>
                          {expense.status === "Submitted" ? "Pending" : expense.status}
                        </span>
                      </td>
                      <td><small>{expense.managerComment || "â€”"}</small></td>
                      <td>
                        {expense.receiptUrl ? (
                          <button 
                            className="btn btn-sm btn-outline-primary" 
                            onClick={() => window.open(getFullUrl(expense.receiptUrl), '_blank')}
                          >
                            View Receipt
                          </button>
                        ) : "â€”"}
                      </td>
                      <td>
                        <div className="d-flex flex-column gap-1">
                          <button 
                            className="btn btn-sm btn-success mb-1 fw-semibold"
                            disabled={expense.status !== "Submitted"}
                            onClick={() => onApprove(expense.id)}
                            style={{ 
                              backgroundColor: expense.status === "Submitted" ? '#198754' : undefined,
                              borderColor: expense.status === "Submitted" ? '#198754' : undefined,
                              borderWidth: '2px',
                              fontSize: '0.8rem',
                              padding: '4px 8px',
                              boxShadow: expense.status === "Submitted" ? '0 2px 4px rgba(25, 135, 84, 0.3)' : undefined,
                              transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => {
                              if (expense.status === "Submitted") {
                                e.target.style.backgroundColor = '#157347';
                                e.target.style.borderColor = '#146c43';
                                e.target.style.transform = 'translateY(-1px)';
                                e.target.style.boxShadow = '0 4px 8px rgba(25, 135, 84, 0.4)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (expense.status === "Submitted") {
                                e.target.style.backgroundColor = '#198754';
                                e.target.style.borderColor = '#198754';
                                e.target.style.transform = 'translateY(0)';
                                e.target.style.boxShadow = '0 2px 4px rgba(25, 135, 84, 0.3)';
                              }
                            }}
                          >
                            <i className="bi bi-check-circle me-1"></i>
                            Approve
                          </button>
                          <button 
                            className="btn btn-sm btn-outline-info mb-1 fw-semibold"
                            disabled={expense.status !== "Submitted"}
                            onClick={() => onSendBack(expense.id)}
                            style={{ borderWidth: '2px', fontSize: '0.8rem', padding: '4px 8px' }}
                          >
                            <i className="bi bi-arrow-return-left me-1"></i>
                            Send Back
                          </button>
                          <button 
                            className="btn btn-sm btn-outline-danger fw-semibold"
                            disabled={expense.status !== "Submitted"}
                            onClick={() => onReject(expense.id)}
                            style={{ borderWidth: '2px', fontSize: '0.8rem', padding: '4px 8px' }}
                          >
                            <i className="bi bi-x-circle me-1"></i>
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="modal-footer d-flex justify-content-end gap-2 p-3">
            <button 
              type="button" 
              className="btn btn-secondary px-4 py-2 fw-semibold"
              onClick={onClose}
              style={{ borderWidth: '2px' }}
            >
              <i className="bi bi-x-lg me-2"></i>
              Close
            </button>
            <button 
              type="button" 
              className="btn btn-success px-4 py-2 fw-bold shadow-sm"
              onClick={handleApproveAll}
              style={{ 
                backgroundColor: '#198754',
                borderColor: '#198754',
                borderWidth: '2px',
                fontSize: '1.05rem',
                boxShadow: '0 4px 8px rgba(25, 135, 84, 0.3)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#157347';
                e.target.style.borderColor = '#146c43';
                e.target.style.transform = 'translateY(-1px)';
                e.target.style.boxShadow = '0 6px 12px rgba(25, 135, 84, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = '#198754';
                e.target.style.borderColor = '#198754';
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 4px 8px rgba(25, 135, 84, 0.3)';
              }}
            >
              <i className="bi bi-check-all me-2"></i>
              Approve
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequestReviewModal;

