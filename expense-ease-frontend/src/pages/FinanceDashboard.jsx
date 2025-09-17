// FinanceDashboard.jsx
import React, { useEffect, useState, useCallback, useRef } from "react";
import { expenseApi, authApi } from "../config/api";
import { getFullUrl } from "../config/api";
import { useToast } from "../context/ToastContext";
import Layout from "../components/Layout";
import { Modal, Button } from "../config/bootstrap";

const FinanceDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [financeRequests, setFinanceRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [financeLoading, setFinanceLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("expenses");
  const [showModal, setShowModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [comment, setComment] = useState("");
  const [selectedExpenseRequest, setSelectedExpenseRequest] = useState(null);
  const [paymentComment, setPaymentComment] = useState("");
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [processingAction, setProcessingAction] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const refreshIntervalRef = useRef(null);
  const { addToast } = useToast();
  
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const fetchFinanceReadyExpenses = useCallback(async (showLoadingState = true) => {
    try {
      if (showLoadingState) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      
      const res = await expenseApi.getFinanceReady();
      setRequests(res.data || []);
      
      if (!showLoadingState) {
        addToast("Data refreshed successfully", "success");
      }
    } catch (err) {
      console.error("Error fetching finance-ready expenses:", err);
      addToast("Failed to load finance-ready expenses", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [addToast]);

  const fetchFinanceRegistrationRequests = useCallback(async (showLoadingState = true) => {
    try {
      if (showLoadingState) {
        setFinanceLoading(true);
      }
      
      const res = await authApi.getFinanceRequests();
      setFinanceRequests(res.data || []);
    } catch (err) {
      console.error("Error fetching finance registration requests:", err);
      addToast("Failed to load finance registration requests", "error");
    } finally {
      setFinanceLoading(false);
    }
  }, [addToast]);

  // Original refreshAllData function restored to ensure no functionality is lost
  const refreshAllData = useCallback(async (showLoadingState = true) => {
    try {
      setRefreshing(true);
      
      await Promise.all([
        fetchFinanceReadyExpenses(showLoadingState),
        fetchFinanceRegistrationRequests(showLoadingState)
      ]);
      
      addToast("All data refreshed successfully", "success");
    } catch (err) {
      console.error("Error refreshing data:", err);
      addToast("Failed to refresh some data", "error");
    } finally {
      setRefreshing(false);
    }
  }, [fetchFinanceReadyExpenses, fetchFinanceRegistrationRequests, addToast]);

  // Keep the tab-specific refresh function for efficiency
  const refreshData = useCallback(() => {
    if (activeTab === "expenses") {
      fetchFinanceReadyExpenses(false);
    } else {
      fetchFinanceRegistrationRequests(false);
    }
  }, [activeTab, fetchFinanceReadyExpenses, fetchFinanceRegistrationRequests]);

  useEffect(() => {
    // Initial data fetch - load all data to ensure everything is available
    refreshAllData(true);
    
    // Set up automatic refresh interval (every 60 seconds)
    refreshIntervalRef.current = setInterval(() => {
      refreshAllData(false);
    }, 60000);
    
    // Clean up interval on unmount
    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [refreshAllData]);

  const handleOpenModal = (request) => {
    setSelectedRequest(request);
    setShowModal(true);
  };

  const handleOpenPaymentModal = (request, action) => {
    setSelectedExpenseRequest(request);
    setProcessingAction(action);
    setPaymentComment("");
    setShowPaymentModal(true);
  };

  const handleApprove = async (approve) => {
    if (!selectedRequest) return;
    
    try {
      await authApi.processFinanceRequest(selectedRequest.id, {
        status: approve ? "Approved" : "Rejected",
        approverId: user.id,
        comment: comment
      });
      
      addToast(`Finance user registration ${approve ? "approved" : "rejected"} successfully`, "success");
      setShowModal(false);
      setComment("");
      fetchFinanceRegistrationRequests(); // Refresh the list
    } catch (err) {
      console.error("Error processing finance request:", err);
      addToast(`Failed to ${approve ? "approve" : "reject"} finance user registration`, "error");
    }
  };

  const handleProcessPayment = async () => {
    if (!selectedExpenseRequest) return;
    
    try {
      await expenseApi.processFinancePayment(
        selectedExpenseRequest.requestId, 
        { 
          status: processingAction,
          comment: paymentComment 
        }
      );
      
      addToast(
        `Payment ${processingAction === 'Completed' ? 'processed' : 'rejected'} successfully`, 
        "success"
      );
      
      setShowPaymentModal(false);
      setPaymentComment("");
      fetchFinanceReadyExpenses(); // Refresh the list
    } catch (err) {
      console.error(`Error ${processingAction.toLowerCase()} payment:`, err);
      addToast(`Failed to ${processingAction.toLowerCase()} payment`, "error");
    }
  };

  const renderExpensesTab = () => (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4 className="text-primary m-0">
          <i className="bi bi-cash-coin me-2"></i>
          Finance Dashboard - Expense Requests
        </h4>
        <button 
          className="btn btn-outline-primary btn-sm"
          onClick={refreshData}
          disabled={refreshing || loading}
        >
          <i className={`bi ${refreshing ? "bi-arrow-repeat spin" : "bi-arrow-clockwise"} me-1`}></i>
          Refresh Data
        </button>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : requests.length === 0 ? (
        <div className="alert alert-info">No requests ready for finance.</div>
      ) : (
        requests.map((req) => (
          <div key={req.requestId} className="card mb-4 shadow-sm">
            <div className="card-header bg-light d-flex justify-content-between">
              <div>
                <h6 className="mb-0 text-muted">Request ID: {req.requestId}</h6>
                <small>Employee: {req.employeeName}</small>
              </div>
              <div className="text-end">
                <strong>Total: ₹{req.totalAmount.toLocaleString()}</strong>
                <br />
                <small>Date: {new Date(req.submissionDate).toLocaleDateString()}</small>
              </div>
            </div>
            <div className="card-body p-0">
              <table className="table table-bordered mb-0">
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
                  {req.expenses.map((e) => (
                    <tr key={e.id}>
                      <td>{new Date(e.date).toLocaleDateString()}</td>
                      <td>{e.category}</td>
                      <td>{e.description}</td>
                      <td>₹{(e.amount ? e.amount.toLocaleString() : "0")}</td>
                      <td>
                        <span
                          className={`badge ${
                            e.status === "Approved"
                              ? "bg-success"
                              : e.status === "Rejected"
                              ? "bg-danger"
                              : "bg-secondary"
                          }`}
                        >
                          {e.status}
                        </span>
                      </td>
                      <td>{e.comment || "—"}</td>
                      <td>
                        {e.receiptUrl ? (
                          <a
                            href={getFullUrl(e.receiptUrl)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            View
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card-footer bg-light">
              <div className="d-flex justify-content-end gap-2">
                <button 
                  className="btn btn-outline-danger px-4 py-2 fw-semibold"
                  onClick={() => handleOpenPaymentModal(req, "Rejected")}
                  style={{ 
                    borderWidth: '2px',
                    transition: 'all 0.3s ease'
                  }}
                >
                  <i className="bi bi-x-circle me-2"></i>
                  Reject Payment
                </button>
                <button 
                  className="btn btn-success px-4 py-2 fw-bold shadow-sm"
                  onClick={() => handleOpenPaymentModal(req, "Completed")}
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
                  <i className="bi bi-check-circle me-2"></i>
                  Process Payment
                </button>
              </div>
            </div>
          </div>
        ))
      )}

      <Modal show={showPaymentModal} onHide={() => setShowPaymentModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Process Payment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedExpenseRequest && (
            <>
              <div className="mb-3">
                <strong>Request ID:</strong> {selectedExpenseRequest.requestId}
              </div>
              <div className="mb-3">
                <strong>Employee:</strong> {selectedExpenseRequest.employeeName}
              </div>
              <div className="mb-3">
                <label htmlFor="paymentComment" className="form-label">
                  Comment (Optional)
                </label>
                <textarea
                  className="form-control"
                  id="paymentComment"
                  rows="3"
                  value={paymentComment}
                  onChange={(e) => setPaymentComment(e.target.value)}
                ></textarea>
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="d-flex justify-content-end gap-2 p-3">
          <Button 
            variant="secondary" 
            onClick={() => setShowPaymentModal(false)}
            className="px-4 py-2 fw-semibold"
          >
            <i className="bi bi-x-lg me-2"></i>
            Cancel
          </Button>
          <Button 
            variant={processingAction === "Rejected" ? "danger" : "success"}
            onClick={handleProcessPayment}
            className="px-4 py-2 fw-bold shadow-sm"
            style={{
              fontSize: '1.05rem',
              borderWidth: '2px',
              ...(processingAction === "Completed" && {
                backgroundColor: '#198754',
                borderColor: '#198754',
                boxShadow: '0 4px 8px rgba(25, 135, 84, 0.3)'
              })
            }}
          >
            <i className={`bi ${processingAction === "Rejected" ? "bi-x-circle" : "bi-check-circle"} me-2`}></i>
            {processingAction === "Rejected" ? "Reject Payment" : "Process Payment"}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );

  const renderFinanceRequestsTab = () => (
    <>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h4 className="text-primary m-0">
          <i className="bi bi-person-plus me-2"></i>
          Finance User Registration Requests
        </h4>
        <button 
          className="btn btn-outline-primary btn-sm"
          onClick={refreshData}
          disabled={refreshing || financeLoading}
        >
          <i className={`bi ${refreshing ? "bi-arrow-repeat spin" : "bi-arrow-clockwise"} me-1`}></i>
          Refresh Data
        </button>
      </div>

      {financeLoading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      ) : financeRequests.length === 0 ? (
        <div className="alert alert-info">No pending finance user registration requests.</div>
      ) : (
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead className="table-light">
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Request Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {financeRequests.map((request) => (
                <tr key={request.id}>
                  <td>{request.name}</td>
                  <td>{request.email}</td>
                  <td>{new Date(request.requestDate).toLocaleString()}</td>
                  <td>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleOpenModal(request)}
                    >
                      Review Request
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal show={showModal} onHide={() => setShowModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>Review Finance User Request</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedRequest && (
            <>
              <div className="mb-3">
                <strong>Name:</strong> {selectedRequest.name}
              </div>
              <div className="mb-3">
                <strong>Email:</strong> {selectedRequest.email}
              </div>
              <div className="mb-3">
                <strong>Request Date:</strong>{" "}
                {new Date(selectedRequest.requestDate).toLocaleString()}
              </div>
              <div className="mb-3">
                <label htmlFor="comment" className="form-label">
                  Comment (Optional)
                </label>
                <textarea
                  className="form-control"
                  id="comment"
                  rows="3"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                ></textarea>
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => handleApprove(false)}>
            Reject
          </Button>
          <Button variant="success" onClick={() => handleApprove(true)}>
            Approve
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );

  return (
    <Layout>
      <div className="container-fluid p-0">
      <div className="d-flex justify-content-center mb-4">
        <div className="btn-group" role="group">
          <button
            type="button"
            className={`btn ${
              activeTab === "expenses" ? "btn-primary" : "btn-outline-primary"
            }`}
            onClick={() => setActiveTab("expenses")}
          >
            <i className="bi bi-cash-coin me-1"></i>
            Expense Requests
          </button>
          <button
            type="button"
            className={`btn ${
              activeTab === "financeRequests" ? "btn-primary" : "btn-outline-primary"
            }`}
            onClick={() => setActiveTab("financeRequests")}
          >
            <i className="bi bi-person-plus me-1"></i>
            Finance User Requests
            {financeRequests.length > 0 && (
              <span className="badge bg-danger ms-1">{financeRequests.length}</span>
            )}
          </button>
        </div>
      </div>

      {activeTab === "expenses" ? renderExpensesTab() : renderFinanceRequestsTab()}
    </div>
    </Layout>
  );
};

export default FinanceDashboard;


