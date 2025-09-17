//ManagerRequests.jsx
import React, { useEffect, useState, useCallback } from "react";
import RequestReviewModal from "./RequestReviewModal";
import SkeletonLoader from "./SkeletonLoader";
import Dialog from "./Dialog";
import { useToast } from "../context/ToastContext";
import { expenseApi } from "../config/api";

const ManagerRequests = () => {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dialogConfig, setDialogConfig] = useState({
    show: false,
    type: null, // 'reject' or 'sendBack'
    expenseId: null,
    error: ""
  });

  const { addToast } = useToast();

  const fetchRequests = async () => {
    try {
      setLoading(true);
      
      // Get the current user's ID from localStorage
      const storedUser = JSON.parse(localStorage.getItem("user"));
      if (!storedUser || !storedUser.id) {
        throw new Error("User ID not found");
      }
      
      // Use getManagerRequests with the manager's ID instead of getGroupedRequests
      const res = await expenseApi.getManagerRequests(storedUser.id);
      
      const filteredRequests = res.data?.filter(request => {
        // Only show requests that have at least one non-approved expense
        return Array.isArray(request.statusSummary) && 
          request.statusSummary.some(status => 
            status === 'Submitted' || status === 'Pending');
      }) || [];
      
      setRequests(filteredRequests);
    } catch (err) {
      console.error("Error fetching requests:", err);
      setError("Failed to load requests. Please try again.");
      addToast("Failed to load requests", "error");
    } finally {
      setLoading(false);
    }
  };

  const updateExpenseStatus = async (expenseId, status, comment = "") => {
    try {
      // Get the current manager's ID from localStorage
      const storedUser = JSON.parse(localStorage.getItem("user"));
      if (!storedUser || !storedUser.id) {
        throw new Error("User ID not found");
      }
      
      await expenseApi.updateExpenseStatus(expenseId, status, comment, storedUser.id);
      await fetchRequests();
      addToast(`Expense ${status.toLowerCase()} successfully`, "success");
    } catch (err) {
      console.error(`Failed to ${status} expense ${expenseId}`, err);
      setError(`Failed to ${status.toLowerCase()} expense. Please try again.`);
      addToast(`Failed to ${status.toLowerCase()} expense. Please try again.`, "error");
    }
  };

  const handleApproveAll = async (expenses) => {
    const pending = expenses.filter((e) => e.status === "Pending" || e.status === "Submitted");
    if (pending.length === 0) return;

    try {
      // Get the current manager's ID from localStorage
      const storedUser = JSON.parse(localStorage.getItem("user"));
      if (!storedUser || !storedUser.id) {
        throw new Error("User ID not found");
      }
      
      await Promise.all(
        pending.map((e) =>
          expenseApi.updateExpenseStatus(e.id, "Approved", "Bulk approved by manager", storedUser.id)
        )
      );
      await fetchRequests();
      addToast("All pending expenses approved successfully", "success");
    } catch (error) {
      console.error("Bulk approval failed:", error);
      addToast("Failed to approve all expenses. Please try again.", "error");
    }
  };

  const handleApprove = async (id) => {
    await updateExpenseStatus(id, "Approved", "Approved by manager");
  };

  const handleReject = (id) => {
    setDialogConfig({
      show: true,
      type: 'reject',
      expenseId: id,
      error: ""
    });
  };

  const handleSendBack = (id) => {
    setDialogConfig({
      show: true,
      type: 'sendBack',
      expenseId: id,
      error: ""
    });
  };

  const handleConfirmReject = async (reason) => {
    if (!reason.trim()) {
      setDialogConfig((prev) => ({ ...prev, error: "Please provide a reason for rejection" }));
      return;
    }

    try {
      await updateExpenseStatus(dialogConfig.expenseId, "Rejected", reason);
      setDialogConfig({ show: false, type: null, expenseId: null, error: "" });
    } catch (err) {
      console.error("Error rejecting expense:", err);
    }
  };

  const handleConfirmSendBack = async (feedback) => {
    if (!feedback.trim()) {
      setDialogConfig((prev) => ({ ...prev, error: "Please provide feedback for the employee" }));
      return;
    }

    try {
      await updateExpenseStatus(dialogConfig.expenseId, "Returned", feedback);
      setDialogConfig({ show: false, type: null, expenseId: null, error: "" });
    } catch (err) {
      console.error("Error sending back expense:", err);
    }
  };

  const handleReviewClick = useCallback((request) => {
    setSelectedRequest(request);
    setShowModal(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowModal(false);
    setSelectedRequest(null);
  }, []);

  useEffect(() => {
    fetchRequests();
  }, []);

  // Determine dialog props based on type (reject or sendBack)
  const dialogProps = dialogConfig.type === 'reject' ? {
    title: "Reject Expense",
    message: "Please provide a reason for rejecting this expense request. This will finalize the rejection.",
    type: "warning",
    confirmLabel: "Reject",
    confirmButtonClass: "btn-danger",
    input: true,
    inputLabel: "Rejection Reason",
    inputPlaceholder: "Enter the reason for rejection...",
    inputError: dialogConfig.error,
    onConfirm: handleConfirmReject
  } : {
    title: "Send Back Expense",
    message: "Please provide feedback to the employee about what needs to be corrected.",
    type: "info",
    confirmLabel: "Send Back",
    confirmButtonClass: "btn-info",
    input: true,
    inputLabel: "Feedback for Employee",
    inputPlaceholder: "Enter your feedback here...",
    inputError: dialogConfig.error,
    onConfirm: handleConfirmSendBack
  };

  return (
    <>
      <div className="container-fluid p-0">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h4 className="text-primary mb-0">
            <i className="bi bi-file-text me-2"></i>
            Pending Expense Requests
          </h4>
          <div className="d-flex gap-2">
            <button className="btn btn-outline-primary btn-sm" onClick={fetchRequests}>
              <i className="bi bi-arrow-clockwise me-1"></i>
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <>
            <SkeletonLoader.Card />
            <SkeletonLoader.Table rows={3} columns={6} />
          </>
        ) : error ? (
          <div className="alert alert-danger d-flex align-items-center" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            <div>{error}</div>
            <button className="btn btn-outline-danger btn-sm ms-auto" onClick={fetchRequests}>
              <i className="bi bi-arrow-clockwise me-1"></i>
              Retry
            </button>
          </div>
        ) : requests.length === 0 ? (
          <div className="alert alert-info d-flex align-items-center" role="alert">
            <i className="bi bi-info-circle-fill me-2"></i>
            <div>No pending requests found.</div>
          </div>
        ) : (
          <div className="card border-0 shadow-sm mb-4">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Request ID</th>
                    <th>Employee</th>
                    <th>Date Submitted</th>
                    <th>Request Date</th>
                    <th>Total Amount</th>
                    <th>Status Summary</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr key={request.requestId}>
                      <td>{request.requestId.substring(0, 8)}...</td>
                      <td>{request.employeeName}</td>
                      <td>{new Date(request.submissionDate).toLocaleDateString()}</td>
                      <td>{request.requestDate ? new Date(request.requestDate).toLocaleDateString() : new Date(request.submissionDate).toLocaleDateString()}</td>
                      <td>
                        <strong>₹{(request.totalAmount ? request.totalAmount.toLocaleString() : "0")}</strong>
                      </td>
                      <td>
                        {Array.isArray(request.statusSummary) && 
                          request.statusSummary.map(status => (
                            <span key={status} className={`badge bg-${
                              status === 'Submitted' ? 'secondary' : 
                              status === 'Pending' ? 'secondary' :
                              status === 'Approved' ? 'success' : 
                              status === 'Rejected' ? 'danger' : 
                              status === 'Returned' ? 'info' :
                              'secondary'} me-1`}>
                              {status === 'Submitted' ? 'Pending' : status}
                            </span>
                          ))}
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          <button 
                            className="btn btn-success btn-sm fw-bold shadow-sm"
                            onClick={() => handleApproveAll(request.expenses)}
                            title="Approve all expenses in this request"
                            style={{ 
                              backgroundColor: '#198754',
                              borderColor: '#198754',
                              borderWidth: '2px',
                              fontSize: '0.9rem',
                              padding: '6px 12px',
                              boxShadow: '0 2px 4px rgba(25, 135, 84, 0.3)',
                              transition: 'all 0.3s ease'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.backgroundColor = '#157347';
                              e.target.style.borderColor = '#146c43';
                              e.target.style.transform = 'translateY(-1px)';
                              e.target.style.boxShadow = '0 4px 8px rgba(25, 135, 84, 0.4)';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.backgroundColor = '#198754';
                              e.target.style.borderColor = '#198754';
                              e.target.style.transform = 'translateY(0)';
                              e.target.style.boxShadow = '0 2px 4px rgba(25, 135, 84, 0.3)';
                            }}>
                            <i className="bi bi-check-all me-1"></i> Approve
                          </button>
                          <button 
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => handleReviewClick(request)}
                            title="Review expense details and view analytics"
                            style={{ borderWidth: '2px' }}>
                            <i className="bi bi-eye me-1"></i> Review Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal for detailed expense review with charts */}
      <RequestReviewModal
        request={selectedRequest}
        show={showModal}
        onClose={handleCloseModal}
        onApprove={handleApprove}
        onReject={handleReject}
        onSendBack={handleSendBack}
        onApproveAll={() => selectedRequest && handleApproveAll(selectedRequest.expenses || [])}
      />

      <Dialog
        show={dialogConfig.show}
        title={dialogProps.title}
        message={dialogProps.message}
        type={dialogProps.type}
        confirmLabel={dialogProps.confirmLabel}
        confirmButtonClass={dialogProps.confirmButtonClass}
        input={dialogProps.input}
        inputLabel={dialogProps.inputLabel}
        inputPlaceholder={dialogProps.inputPlaceholder}
        inputError={dialogConfig.error}
        onConfirm={dialogConfig.type === 'reject' ? handleConfirmReject : handleConfirmSendBack}
        onCancel={() => setDialogConfig({ show: false, type: null, expenseId: null, error: "" })}
      />
    </>
  );
};

export default ManagerRequests;

