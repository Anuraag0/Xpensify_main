//ForgotPassword.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi } from "../config/api";
import { useToast } from "../context/ToastContext";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Use the configured API instead of direct axios call
      await authApi.forgotPassword(email);
      setSubmitted(true);
      addToast("Reset link sent successfully.", "success");
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (err) {
      console.error("Forgot password error:", err);
      setError(err.message || "Something went wrong. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center"
      style={{
        backgroundImage: "url('/login-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5 col-xl-4">
            <div className="card border-0 shadow-lg" style={{ backgroundColor: "rgba(255, 255, 255, 0.95)" }}>
              <div className="card-body p-5">
                <div className="text-center mb-4">
                  <i className="bi bi-shield-lock display-1 text-primary mb-3"></i>
                  <h3 className="fw-bold mb-1">Forgot Password?</h3>
                  <p className="text-muted">
                    {submitted
                      ? "If this email is registered, a reset link has been sent."
                      : "Enter your email to receive password reset instructions."
                    }
                  </p>
                </div>

                {error && (
                  <div className="alert alert-danger d-flex align-items-center mb-4" role="alert">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    <div>{error}</div>
                  </div>
                )}

                {!submitted && (
                  <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                      <label className="form-label">Email Address</label>
                      <div className="input-group">
                        <span className="input-group-text">
                          <i className="bi bi-envelope"></i>
                        </span>
                        <input
                          type="email"
                          className={`form-control $ {error ? "is-invalid" : ""}`}
                          placeholder="Enter your email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setError("");
                          }}
                        />
                      </div>
                    </div>

                    <div className="d-grid mb-4">
                      <button type="submit" className="btn btn-primary py-2" disabled={loading}>
                        {loading ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                            Sending...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-send me-2"></i>
                            Send Reset Link
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}

                <div className="text-center">
                  <button
                    type="button"
                    className="btn btn-link text-decoration-none"
                    onClick={() => navigate("/login")}
                  >
                    <i className="bi bi-arrow-left me-1"></i>
                    Back to Login
                  </button>
                </div>

                {submitted && (
                  <div className="mt-4">
                    <div className="progress" style={{ height: "4px" }}>
                      <div
                        className="progress-bar progress-bar-striped progress-bar-animated"
                        style={{ width: "100%" }}
                      ></div>
                    </div>
                    <p className="text-center text-muted small mt-2">
                      Redirecting to login page...
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;