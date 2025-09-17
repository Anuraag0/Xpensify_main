//ApprovedExpenses.jsx
import React, { useState, useEffect } from 'react';
import { expenseApi } from '../config/api';
import { useToast } from '../context/ToastContext';
import SkeletonLoader from '../components/SkeletonLoader';
import Layout from '../components/Layout';
import { Pie, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

const ApprovedExpenses = () => {
  const [approvedRequests, setApprovedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [chartData, setChartData] = useState(null);
  const { addToast } = useToast();

  useEffect(() => {
    const fetchApprovedRequests = async () => {
      try {
        setLoading(true);
        const res = await expenseApi.getGroupedRequests();
        
        // Filter to only include approved requests
        const filteredRequests = res.data?.filter(request => {
          const hasOnlyApprovedStatus = Array.isArray(request.statusSummary) && 
            !request.statusSummary.some(status => 
              status === 'Submitted' || status === 'Pending');
              
          const hasApprovedExpenses = request.expenses?.some(exp => 
            exp.status === 'Approved'
          );
          
          return hasApprovedExpenses;
        }) || [];
        
        setApprovedRequests(filteredRequests);
        
        // Process data for charts if we have approved expenses
        if (filteredRequests.length > 0) {
          processChartData(filteredRequests);
        }
      } catch (err) {
        console.error('Error fetching approved expenses:', err);
        setError('Failed to load approved expenses. Please try again.');
        addToast('Failed to load approved expenses', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchApprovedRequests();
  }, [addToast]);

  const processChartData = (requests) => {
    // Extract all approved expenses from all requests
    const allApprovedExpenses = requests.flatMap(request => 
      request.expenses.filter(exp => exp.status === 'Approved')
    );

    // Process category distribution
    const categories = {};
    allApprovedExpenses.forEach(exp => {
      categories[exp.category] = (categories[exp.category] || 0) + exp.amount;
    });
    
    // Prepare chart data
    const data = {
      labels: Object.keys(categories),
      datasets: [
        {
          label: 'Expense Amount by Category',
          data: Object.values(categories),
          backgroundColor: [
            'rgba(75, 192, 192, 0.6)',
            'rgba(54, 162, 235, 0.6)',
            'rgba(255, 206, 86, 0.6)',
            'rgba(153, 102, 255, 0.6)',
            'rgba(255, 99, 132, 0.6)',
            'rgba(255, 159, 64, 0.6)',
          ],
          borderColor: [
            'rgba(75, 192, 192, 1)',
            'rgba(54, 162, 235, 1)',
            'rgba(255, 206, 86, 1)',
            'rgba(153, 102, 255, 1)',
            'rgba(255, 99, 132, 1)',
            'rgba(255, 159, 64, 1)',
          ],
          borderWidth: 1,
        }
      ]
    };
    
    setChartData(data);
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          boxWidth: 12,
          font: { size: 11 }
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
              label += '₹' + context.parsed.toLocaleString();
            }
            return label;
          }
        }
      }
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status?.toLowerCase()) {
      case "approved": return "bg-success";
      case "rejected": return "bg-danger";
      case "pending": 
      case "submitted": 
        return "bg-secondary";
      case "draft": return "bg-secondary";
      default: return "bg-secondary";
    }
  };

  if (loading) {
    return (
      <div className="container py-4">
        <h4 className="text-primary mb-3">
          <i className="bi bi-check-circle me-2"></i>
          Approved Expenses
        </h4>
        <SkeletonLoader.Card />
        <SkeletonLoader.Table rows={3} columns={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-4">
        <h4 className="text-primary mb-3">
          <i className="bi bi-check-circle me-2"></i>
          Approved Expenses
        </h4>
        <div className="alert alert-danger d-flex align-items-center" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          <div>{error}</div>
        </div>
      </div>
    );
  }

  // Calculate total approved amount
  const totalApprovedAmount = approvedRequests.reduce((total, request) => {
    const approvedAmount = request.expenses
      .filter(exp => exp.status === 'Approved')
      .reduce((sum, exp) => sum + exp.amount, 0);
    return total + approvedAmount;
  }, 0);

  return (
    <Layout>
      <div className="container-fluid py-4">
      <h4 className="text-primary mb-4">
        <i className="bi bi-check-circle me-2"></i>
        Approved Expenses
      </h4>

      {/* Stats Summary */}
      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h6 className="card-title text-success">Total Approved Amount</h6>
              <h2 className="mt-3 mb-0">₹{totalApprovedAmount.toLocaleString()}</h2>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h6 className="card-title text-primary">Approved Requests</h6>
              <h2 className="mt-3 mb-0">{approvedRequests.length}</h2>
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h6 className="card-title text-info">Average Approved</h6>
              <h2 className="mt-3 mb-0">
                ₹{approvedRequests.length > 0 
                   ? Math.round(totalApprovedAmount / approvedRequests.length).toLocaleString() 
                   : 0}
              </h2>
            </div>
          </div>
        </div>
      </div>

      {/* Chart Section */}
      {chartData && (
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <h5 className="card-title mb-3">Category Distribution</h5>
            <div style={{ height: '300px', position: 'relative' }}>
              <Doughnut data={chartData} options={chartOptions} />
            </div>
          </div>
        </div>
      )}

      {/* Approved Expenses Table */}
      {approvedRequests.length === 0 ? (
        <div className="alert alert-info d-flex align-items-center">
          <i className="bi bi-info-circle-fill me-2"></i>
          <div>No approved expenses found.</div>
        </div>
      ) : (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-0">
            {approvedRequests.map((request) => (
              <div key={request.requestId} className="mb-4">
                <div className="bg-light p-3 border-bottom">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <h6 className="mb-1">Request: {request.requestId.substring(0, 8)}...</h6>
                      <div className="text-muted small">
                        Employee: {request.employeeName} | Date: {new Date(request.submissionDate).toLocaleDateString()}
                      </div>
                    </div>
                    <div>
                      <span className="badge bg-success">Approved</span>
                    </div>
                  </div>
                </div>
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Date</th>
                        <th>Category</th>
                        <th>Description</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Comments</th>
                      </tr>
                    </thead>
                    <tbody>
                      {request.expenses.map((expense) => (
                        <tr key={expense.id}>
                          <td>{new Date(expense.date).toLocaleDateString()}</td>
                          <td><span className="badge bg-primary text-light">{expense.category}</span></td>
                          <td>{expense.description}</td>
                          <td>₹{expense.amount.toLocaleString()}</td>
                          <td>
                            <span className={`badge ${getStatusBadgeClass(expense.status)}`}>
                              {expense.status === 'Approved' && <span className="badge bg-success text-light">Approved</span>}
                              {expense.status === 'Rejected' && <span className="badge bg-danger text-light">Rejected</span>}
                              {expense.status === 'Pending' && <span className="badge bg-secondary text-light">Pending</span>}
                              {expense.status === 'Submitted' && <span className="badge bg-secondary text-light">Submitted</span>}
                              {expense.status === 'Draft' && <span className="badge bg-secondary text-light">Draft</span>}
                            </span>
                          </td>
                          <td>{expense.managerComment || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="table-light">
                      <tr>
                        <td colSpan="3"><strong>Request Total</strong></td>
                        <td colSpan="3">
                          <strong>₹{request.expenses
                            .filter(exp => exp.status === 'Approved')
                            .reduce((sum, exp) => sum + exp.amount, 0)
                            .toLocaleString()}</strong>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  </Layout>
  );
};

export default ApprovedExpenses;