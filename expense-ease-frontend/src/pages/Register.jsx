//Register.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { motion } from "framer-motion";

const Register = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { register, isAuthenticated } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // For two-step registration form

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const validate = (currentStep) => {
    const newErrors = {};
    
    if (currentStep === 1) {
      if (!form.name.trim()) newErrors.name = "Name is required";
      
      // Email validation
      if (!form.email.trim()) {
        newErrors.email = "Email is required";
      } else {
        // Email regex pattern
        const emailPattern = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,4}$/i;
        if (!emailPattern.test(form.email)) {
          newErrors.email = "Please enter a valid email address";
        }
      }
    } else {
      // Password validation with industry standards
      if (!form.password.trim()) {
        newErrors.password = "Password is required";
      } else if (form.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters long";
      } else {
        const hasUpperCase = /[A-Z]/.test(form.password);
        const hasLowerCase = /[a-z]/.test(form.password);
        const hasNumber = /\d/.test(form.password);
        const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(form.password);
        
        if (!(hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar)) {
          newErrors.password = "Password must include uppercase, lowercase, number, and special character";
        }
      }
      
      if (!form.role) newErrors.role = "Please select a role";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleNext = () => {
    if (validate(1)) {
      setStep(2);
    } else {
      addToast("Please fill in all required fields correctly", "warning");
    }
  };

  const handlePrevious = () => {
    setStep(1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate(2)) {
      addToast("Please fill in all required fields correctly", "warning");
      return;
    }

    setLoading(true);

    try {
      const result = await register(form);
      addToast(result.message || "Registration successful! Please login to continue.", "success");
      navigate("/login");
    } catch (err) {
      console.error("Registration error:", err);
      // Check if the error is about email already existing
      if (err.message?.toLowerCase().includes("email is already registered")) {
        // Set specific error for email field
        setErrors(prev => ({ ...prev, email: "Email is already registered" }));
        setStep(1); // Go back to first step if email error
        addToast("This email is already registered. Please use a different email or login to your existing account.", "error");
      } else {
        // Handle other registration errors
        addToast(err.message || "Registration failed. Please try again.", "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center position-relative"
      style={{
        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        overflow: 'hidden'
      }}
    >
      {/* Animated background elements */}
      <div className="position-absolute w-100 h-100" style={{ 
        background: 'url("data:image/svg+xml,%3Csvg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.05"%3E%3Cpath d="m20 20 20-20H20z"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
        zIndex: 1
      }} />
      
      {/* Floating shapes */}
      <motion.div 
        className="position-absolute"
        style={{ 
          width: '250px', 
          height: '250px', 
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
          borderRadius: '50%',
          top: '5%',
          left: '5%',
          zIndex: 1
        }}
        animate={{ 
          y: [0, -30, 0],
          scale: [1, 1.2, 1],
          rotate: [0, 180, 360]
        }}
        transition={{ 
          duration: 20,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      <motion.div 
        className="position-absolute"
        style={{ 
          width: '180px', 
          height: '180px', 
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%)',
          borderRadius: '30px',
          bottom: '10%',
          right: '10%',
          zIndex: 1
        }}
        animate={{ 
          y: [0, 25, 0],
          x: [0, -15, 0],
          rotate: [0, -90, 0]
        }}
        transition={{ 
          duration: 15,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 2
        }}
      />

      <div className="container position-relative py-5" style={{ zIndex: 2 }}>
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5 col-xl-4">
            <motion.div 
              className="card border-0 shadow-2xl" 
              style={{ 
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(20px)',
                borderRadius: '24px',
                border: '1px solid rgba(255, 255, 255, 0.2)'
              }}
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            >
              <div className="card-header bg-transparent border-0 pt-5 pb-2 text-center">
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.8, delay: 0.3, type: "spring", stiffness: 100 }}
                >
                  <div 
                    className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                    style={{
                      width: '80px',
                      height: '80px',
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      boxShadow: '0 8px 25px rgba(240, 147, 251, 0.3)'
                    }}
                  >
                    <i className="bi bi-person-plus-fill fs-1 text-white"></i>
                  </div>
                </motion.div>
                <motion.h3 
                  className="fw-bold mb-2"
                  style={{ color: '#2c2c54' }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.5 }}
                >
                  Create Account
                </motion.h3>
                <motion.p 
                  className="text-muted mb-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.7 }}
                >
                  Join Xpensify in two simple steps
                </motion.p>
                
                {/* Modern Step Indicator */}
                <motion.div 
                  className="d-flex justify-content-center mb-3"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.8 }}
                >
                  <div className="d-flex align-items-center" style={{ gap: '15px' }}>
                    <div 
                      className="d-flex align-items-center justify-content-center fw-bold"
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: step >= 1 ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' : '#e9ecef',
                        color: step >= 1 ? 'white' : '#6c757d',
                        transition: 'all 0.3s ease',
                        boxShadow: step >= 1 ? '0 4px 15px rgba(240, 147, 251, 0.3)' : 'none'
                      }}
                    >
                      1
                    </div>
                    <div 
                      style={{
                        width: '50px',
                        height: '3px',
                        borderRadius: '3px',
                        background: step >= 2 ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' : '#e9ecef',
                        transition: 'all 0.3s ease'
                      }}
                    />
                    <div 
                      className="d-flex align-items-center justify-content-center fw-bold"
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: step >= 2 ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' : '#e9ecef',
                        color: step >= 2 ? 'white' : '#6c757d',
                        transition: 'all 0.3s ease',
                        boxShadow: step >= 2 ? '0 4px 15px rgba(240, 147, 251, 0.3)' : 'none'
                      }}
                    >
                      2
                    </div>
                  </div>
                </motion.div>
              </div>
              
              <div className="card-body p-4">
                <form onSubmit={handleSubmit}>
                  {step === 1 ? (
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="mb-3">
                        <label className="form-label small fw-semibold">Full Name</label>
                        <div className="input-group">
                          <span className="input-group-text bg-light border-end-0">
                            <i className="bi bi-person text-primary"></i>
                          </span>
                          <input
                            type="text"
                            name="name"
                            className={`form-control bg-light border-start-0 ${errors.name ? "is-invalid" : ""}`}
                            placeholder="Enter your full name"
                            value={form.name}
                            onChange={handleChange}
                          />
                          {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                        </div>
                      </div>

                      <div className="mb-3">
                        <label className="form-label small fw-semibold">Email Address</label>
                        <div className="input-group">
                          <span className="input-group-text bg-light border-end-0">
                            <i className="bi bi-envelope text-primary"></i>
                          </span>
                          <input
                            type="email"
                            name="email"
                            className={`form-control bg-light border-start-0 ${errors.email ? "is-invalid" : ""}`}
                            placeholder="Enter your email"
                            value={form.email}
                            onChange={handleChange}
                          />
                          {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                        </div>
                        <small className="text-muted">We'll never share your email with anyone else</small>
                      </div>

                      <div className="d-grid mt-4">
                        <motion.button 
                          type="button" 
                          className="btn btn-primary py-2"
                          onClick={handleNext}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          Continue
                          <i className="bi bi-arrow-right ms-2"></i>
                        </motion.button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <div className="mb-3">
                        <label className="form-label small fw-semibold">Password</label>
                        <div className="input-group">
                          <span className="input-group-text bg-light border-end-0">
                            <i className="bi bi-lock text-primary"></i>
                          </span>
                          <input
                            type="password"
                            name="password"
                            className={`form-control bg-light border-start-0 ${errors.password ? "is-invalid" : ""}`}
                            placeholder="Create a password"
                            value={form.password}
                            onChange={handleChange}
                          />
                          {errors.password && <div className="invalid-feedback">{errors.password}</div>}
                        </div>
                        {/* Enhanced Password Strength Indicator */}
                        {form.password && (
                          <div className="password-strength mt-2">
                            <div className="d-flex justify-content-between mb-1">
                              <small className="text-muted">Password Strength:</small>
                              <small style={{ 
                                color: (() => {
                                  const strength = (form.password.length >= 8 ? 25 : 0) +
                                                 (/[A-Z]/.test(form.password) ? 25 : 0) +
                                                 (/[a-z]/.test(form.password) ? 25 : 0) +
                                                 (/\d/.test(form.password) ? 25 : 0) +
                                                 (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(form.password) ? 25 : 0);
                                  if (strength < 50) return '#dc3545';
                                  if (strength < 100) return '#ffc107';
                                  return '#28a745';
                                })(),
                                fontWeight: '600'
                              }}>
                                {(() => {
                                  const strength = (form.password.length >= 8 ? 25 : 0) +
                                                 (/[A-Z]/.test(form.password) ? 25 : 0) +
                                                 (/[a-z]/.test(form.password) ? 25 : 0) +
                                                 (/\d/.test(form.password) ? 25 : 0) +
                                                 (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(form.password) ? 25 : 0);
                                  if (strength < 50) return 'Weak';
                                  if (strength < 100) return 'Medium';
                                  return 'Strong';
                                })()}
                              </small>
                            </div>
                            <div className="progress" style={{ height: "6px", backgroundColor: '#e9ecef' }}>
                              <div 
                                className="progress-bar" 
                                style={{ 
                                  width: `${Math.min(
                                    ((form.password.length >= 8 ? 25 : 0) +
                                    (/[A-Z]/.test(form.password) ? 25 : 0) +
                                    (/[a-z]/.test(form.password) ? 25 : 0) +
                                    (/\d/.test(form.password) ? 25 : 0) +
                                    (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(form.password) ? 25 : 0)),
                                    100)}%`,
                                  backgroundColor: (() => {
                                    const strength = (form.password.length >= 8 ? 25 : 0) +
                                                   (/[A-Z]/.test(form.password) ? 25 : 0) +
                                                   (/[a-z]/.test(form.password) ? 25 : 0) +
                                                   (/\d/.test(form.password) ? 25 : 0) +
                                                   (/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(form.password) ? 25 : 0);
                                    if (strength < 50) return '#dc3545';
                                    if (strength < 100) return '#ffc107';
                                    return '#28a745';
                                  })(),
                                  transition: 'width 0.3s ease, background-color 0.3s ease'
                                }}
                              ></div>
                            </div>
                            <div className="mt-1">
                              <small className="text-muted d-block">
                                Requirements: 
                                <span className={`ms-1 ${form.password.length >= 8 ? 'text-success' : 'text-muted'}`}>
                                  <i className={`bi ${form.password.length >= 8 ? 'bi-check-circle' : 'bi-circle'} me-1`}></i>
                                  8+ characters
                                </span>
                                <span className={`ms-2 ${/[A-Z]/.test(form.password) ? 'text-success' : 'text-muted'}`}>
                                  <i className={`bi ${/[A-Z]/.test(form.password) ? 'bi-check-circle' : 'bi-circle'} me-1`}></i>
                                  Uppercase
                                </span>
                                <span className={`ms-2 ${/\d/.test(form.password) ? 'text-success' : 'text-muted'}`}>
                                  <i className={`bi ${/\d/.test(form.password) ? 'bi-check-circle' : 'bi-circle'} me-1`}></i>
                                  Number
                                </span>
                                <span className={`ms-2 ${/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(form.password) ? 'text-success' : 'text-muted'}`}>
                                  <i className={`bi ${/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(form.password) ? 'bi-check-circle' : 'bi-circle'} me-1`}></i>
                                  Special char
                                </span>
                              </small>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mb-3">
                        <label className="form-label small fw-semibold">Role</label>
                        <div className="input-group">
                          <span className="input-group-text bg-light border-end-0">
                            <i className="bi bi-person-badge text-primary"></i>
                          </span>
                          <select
                            name="role"
                            className={`form-select bg-light border-start-0 ${errors.role ? "is-invalid" : ""}`}
                            value={form.role}
                            onChange={handleChange}
                          >
                            <option value="">Select Role</option>
                            <option value="Employee">Employee</option>
                            <option value="Manager">Manager</option>
                            <option value="Finance">Finance</option>
                          </select>
                          {errors.role && <div className="invalid-feedback">{errors.role}</div>}
                        </div>
                      </div>

                      <div className="d-flex gap-2 mt-4">
                        <motion.button 
                          type="button" 
                          className="btn btn-outline-secondary flex-grow-1 py-2"
                          onClick={handlePrevious}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          <i className="bi bi-arrow-left me-2"></i>
                          Back
                        </motion.button>
                        <motion.button 
                          type="submit" 
                          className="btn btn-primary flex-grow-1 py-2"
                          disabled={loading}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          {loading ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                              Creating...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-person-plus me-2"></i>
                              Register
                            </>
                          )}
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                </form>
              </div>
              
              <div className="card-footer bg-transparent border-0 text-center pb-4">
                <p className="mb-2">
                  Already have an account?{" "}
                  <motion.button
                    type="button"
                    className="btn btn-link text-decoration-none p-0"
                    onClick={() => navigate("/login")}
                    whileHover={{ scale: 1.05 }}
                  >
                    Login here
                  </motion.button>
                </p>
                <button
                  type="button"
                  className="btn btn-light btn-sm rounded-pill px-3 mt-2"
                  onClick={() => navigate("/")}
                >
                  <i className="bi bi-house-door me-2"></i>
                  Back to Home
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
