//ResetPassword.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { authApi } from "../config/api";
import { useToast } from "../context/ToastContext";

const ResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToast } = useToast();
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isTokenValid, setIsTokenValid] = useState(null);
  const [isResetting, setIsResetting] = useState(false);
  const [resetComplete, setResetComplete] = useState(false);
  const [error, setError] = useState("");

  // Password strength calculation
  const calculatePasswordStrength = (password) => {
    let strength = 0;
    const checks = {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)
    };

    Object.values(checks).forEach(check => {
      if (check) strength += 20;
    });

    return { strength: Math.min(strength, 100), checks };
  };

  const getStrengthLabel = (strength) => {
    if (strength === 0) return { label: "", color: "transparent" };
    if (strength < 40) return { label: "Weak", color: "#dc3545" };
    if (strength < 80) return { label: "Medium", color: "#ffc107" };
    return { label: "Strong", color: "#28a745" };
  };

  const passwordStrength = calculatePasswordStrength(password);
  const strengthInfo = getStrengthLabel(passwordStrength.strength);

  // Extract email and token from query parameters
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const emailParam = params.get("email");
    const tokenParam = params.get("token");

    if (emailParam && tokenParam) {
      setEmail(emailParam);
      setToken(tokenParam);
      validateToken(emailParam, tokenParam);
    } else {
      setError("Invalid reset link. Please request a new password reset.");
      setIsTokenValid(false);
    }
  }, [location]);

  const validateToken = async (email, token) => {
    try {
      const response = await authApi.validateResetToken(email, token);
      if (response.data.valid) {
        setIsTokenValid(true);
      } else {
        setError("This password reset link has expired or is invalid. Please request a new one.");
        setIsTokenValid(false);
      }
    } catch (err) {
      console.error("Token validation error:", err);
      setError("Failed to validate reset token. Please try again.");
      setIsTokenValid(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    
    // Reset error
    setError("");

    // Validation
    if (!password || !confirmPassword) {
      setError("Please fill in all fields.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // Check password strength
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    // Regular expressions to check for different character types
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password);

    if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      setError("Password must include uppercase, lowercase, number, and special character.");
      return;
    }

    setIsResetting(true);

    try {
      await authApi.resetPassword(email, token, password);
      setResetComplete(true);
      addToast("Password reset successful! You can now log in with your new password.", "success");
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (err) {
      console.error("Password reset error:", err);
      setError(err.message || "Failed to reset password. Please try again.");
    } finally {
      setIsResetting(false);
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
                  <i className={`bi bi-${resetComplete ? "check-circle" : "key"} display-1 text-${resetComplete ? "success" : "primary"} mb-3`}></i>
                  <h3 className="fw-bold mb-1">
                    {resetComplete ? "Password Reset Complete" : "Reset Your Password"}
                  </h3>
                  <p className="text-muted">
                    {resetComplete
                      ? "Your password has been reset successfully."
                      : isTokenValid === false
                      ? "This reset link is invalid or has expired."
                      : isTokenValid === null
                      ? "Validating reset link..."
                      : "Create a new password for your account."}
                  </p>
                </div>

                {error && (
                  <div className="alert alert-danger d-flex align-items-center mb-4" role="alert">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    <div>{error}</div>
                  </div>
                )}

                {isTokenValid === null && (
                  <div className="d-flex justify-content-center my-4">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                )}

                {isTokenValid === true && !resetComplete && (
                  <form onSubmit={handleResetPassword}>
                    <div className="mb-3">
                      <label className="form-label">New Password</label>
                      <div className="input-group">
                        <span className="input-group-text">
                          <i className="bi bi-lock"></i>
                        </span>
                        <input
                          type="password"
                          className="form-control"
                          placeholder="Enter new password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                      </div>
                      
                      {/* Password Strength Indicator */}
                      {password && (
                        <div className="mt-2">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <small className="text-muted">Password Strength:</small>
                            <small style={{ color: strengthInfo.color, fontWeight: '600' }}>
                              {strengthInfo.label}
                            </small>
                          </div>
                          <div className="progress" style={{ height: '6px', backgroundColor: '#e9ecef' }}>
                            <div 
                              className="progress-bar transition-all" 
                              style={{ 
                                width: `${passwordStrength.strength}%`,
                                backgroundColor: strengthInfo.color,
                                transition: 'width 0.3s ease, background-color 0.3s ease'
                              }}
                            ></div>
                          </div>
                          <div className="mt-1">
                            <small className="text-muted d-block">
                              Requirements: 
                              <span className={`ms-1 ${passwordStrength.checks.length ? 'text-success' : 'text-muted'}`}>
                                <i className={`bi ${passwordStrength.checks.length ? 'bi-check-circle' : 'bi-circle'} me-1`}></i>
                                8+ characters
                              </span>
                              <span className={`ms-2 ${passwordStrength.checks.uppercase ? 'text-success' : 'text-muted'}`}>
                                <i className={`bi ${passwordStrength.checks.uppercase ? 'bi-check-circle' : 'bi-circle'} me-1`}></i>
                                Uppercase
                              </span>
                              <span className={`ms-2 ${passwordStrength.checks.number ? 'text-success' : 'text-muted'}`}>
                                <i className={`bi ${passwordStrength.checks.number ? 'bi-check-circle' : 'bi-circle'} me-1`}></i>
                                Number
                              </span>
                              <span className={`ms-2 ${passwordStrength.checks.special ? 'text-success' : 'text-muted'}`}>
                                <i className={`bi ${passwordStrength.checks.special ? 'bi-check-circle' : 'bi-circle'} me-1`}></i>
                                Special char
                              </span>
                            </small>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mb-4">
                      <label className="form-label">Confirm Password</label>
                      <div className="input-group">
                        <span className="input-group-text">
                          <i className="bi bi-lock-fill"></i>
                        </span>
                        <input
                          type="password"
                          className="form-control"
                          placeholder="Confirm new password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="d-grid mb-4">
                      <button type="submit" className="btn btn-primary py-2" disabled={isResetting}>
                        {isResetting ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                            Resetting...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-check2-circle me-2"></i>
                            Reset Password
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {(isTokenValid === false || resetComplete) && (
                  <div className="text-center mt-3">
                    <button
                      type="button"
                      className="btn btn-outline-primary"
                      onClick={() => navigate("/login")}
                    >
                      <i className="bi bi-arrow-left me-2"></i>
                      Back to Login
                    </button>
                  </div>
                )}

                {resetComplete && (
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

export default ResetPassword;
