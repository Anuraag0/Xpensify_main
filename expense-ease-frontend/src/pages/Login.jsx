//Login.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { motion } from "framer-motion";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { addToast } = useToast();
  const { login, isAuthenticated } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  
  // Check if redirected due to session expiration
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const session = searchParams.get('session');
    if (session === 'expired') {
      addToast('Your session has expired. Please login again.', 'warning');
      // Clean up URL parameter
      navigate('/login', { replace: true });
    }
  }, [location, addToast, navigate]);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated()) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const validate = () => {
    const newErrors = {};
    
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
    
    // Password validation
    if (!form.password.trim()) {
      newErrors.password = "Password is required";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      addToast("Please fill in all required fields", "warning");
      return;
    }
  
    // Limit login attempts for security
    if (loginAttempts >= 5) {
      addToast("Too many login attempts. Please try again later or reset your password.", "error");
      navigate("/forgot-password");
      return;
    }

    setLoading(true);
  
    try {
      const user = await login(form);
      
      // Reset login attempts on successful login
      setLoginAttempts(0);
      addToast(`Welcome back, ${user.name}!`, "success");
  
      // Redirect based on role
      if (user.role === "Finance") {
        navigate("/finance-dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      // Increment login attempts on failure
      setLoginAttempts(prev => prev + 1);
      
      // If we're reaching the limit, warn the user
      if (loginAttempts >= 3) {
        addToast(`Multiple failed login attempts detected. ${5 - loginAttempts} attempts remaining before lockout.`, "warning");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center justify-content-center position-relative"
      style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        overflow: 'hidden'
      }}
    >
      {/* Animated background elements */}
      <div className="position-absolute w-100 h-100" style={{ 
        background: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.05"%3E%3Ccircle cx="30" cy="30" r="4"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
        zIndex: 1
      }} />
      
      {/* Floating shapes */}
      <motion.div 
        className="position-absolute"
        style={{ 
          width: '200px', 
          height: '200px', 
          background: 'linear-gradient(135deg, rgba(79, 172, 254, 0.1) 0%, rgba(0, 242, 254, 0.1) 100%)',
          borderRadius: '50%',
          top: '10%',
          left: '10%',
          zIndex: 1
        }}
        animate={{ 
          y: [0, -20, 0],
          scale: [1, 1.1, 1]
        }}
        transition={{ 
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      
      <motion.div 
        className="position-absolute"
        style={{ 
          width: '150px', 
          height: '150px', 
          background: 'linear-gradient(135deg, rgba(240, 147, 251, 0.1) 0%, rgba(245, 87, 108, 0.1) 100%)',
          borderRadius: '50%',
          bottom: '15%',
          right: '15%',
          zIndex: 1
        }}
        animate={{ 
          y: [0, 15, 0],
          x: [0, -10, 0]
        }}
        transition={{ 
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1
        }}
      />

      <div className="container position-relative" style={{ zIndex: 2 }}>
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
                      background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                      boxShadow: '0 8px 25px rgba(79, 172, 254, 0.3)'
                    }}
                  >
                    <i className="bi bi-credit-card-2-back fs-1 text-white"></i>
                  </div>
                </motion.div>
                <motion.h3 
                  className="fw-bold mb-2"
                  style={{ color: '#2c2c54' }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.5 }}
                >
                  Welcome Back
                </motion.h3>
                <motion.p 
                  className="text-muted mb-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.7 }}
                >
                  Sign in to manage your expenses
                </motion.p>
              </div>
              
              <div className="card-body px-5 py-4">
                <form onSubmit={handleSubmit}>
                  <motion.div 
                    className="mb-4"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.6 }}
                  >
                    <label className="form-label fw-semibold" style={{ color: '#2c2c54' }}>
                      Email Address
                    </label>
                    <div className="position-relative">
                      <input
                        type="email"
                        name="email"
                        className={`form-control form-control-lg ${errors.email ? "is-invalid" : ""}`}
                        style={{
                          borderRadius: '12px',
                          border: '2px solid #f1f3f4',
                          paddingLeft: '50px',
                          backgroundColor: '#fafbfc',
                          transition: 'all 0.3s ease'
                        }}
                        placeholder="Enter your email"
                        value={form.email}
                        onChange={handleChange}
                        onFocus={(e) => {
                          e.target.style.borderColor = '#4facfe';
                          e.target.style.boxShadow = '0 0 0 3px rgba(79, 172, 254, 0.1)';
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#f1f3f4';
                          e.target.style.boxShadow = 'none';
                        }}
                        autoComplete="email"
                      />
                      <div 
                        className="position-absolute start-0 top-50 translate-middle-y ms-3"
                        style={{ color: '#4facfe' }}
                      >
                        <i className="bi bi-envelope-fill"></i>
                      </div>
                      {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                    </div>
                  </motion.div>

                  <motion.div 
                    className="mb-4"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.7 }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <label className="form-label fw-semibold mb-0" style={{ color: '#2c2c54' }}>
                        Password
                      </label>
                      <motion.button
                        type="button"
                        className="btn btn-link text-decoration-none p-0 small"
                        style={{ color: '#4facfe' }}
                        onClick={() => navigate("/forgot-password")}
                        whileHover={{ scale: 1.05 }}
                      >
                        Forgot password?
                      </motion.button>
                    </div>
                    <div className="position-relative">
                      <input
                        type="password"
                        name="password"
                        className={`form-control form-control-lg ${errors.password ? "is-invalid" : ""}`}
                        style={{
                          borderRadius: '12px',
                          border: '2px solid #f1f3f4',
                          paddingLeft: '50px',
                          backgroundColor: '#fafbfc',
                          transition: 'all 0.3s ease'
                        }}
                        placeholder="Enter your password"
                        value={form.password}
                        onChange={handleChange}
                        onFocus={(e) => {
                          e.target.style.borderColor = '#4facfe';
                          e.target.style.boxShadow = '0 0 0 3px rgba(79, 172, 254, 0.1)';
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#f1f3f4';
                          e.target.style.boxShadow = 'none';
                        }}
                        autoComplete="current-password"
                      />
                      <div 
                        className="position-absolute start-0 top-50 translate-middle-y ms-3"
                        style={{ color: '#4facfe' }}
                      >
                        <i className="bi bi-lock-fill"></i>
                      </div>
                      {errors.password && <div className="invalid-feedback">{errors.password}</div>}
                    </div>
                  </motion.div>

                  <motion.div 
                    className="d-grid mt-4 mb-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.8 }}
                  >
                    <motion.button 
                      type="submit" 
                      className="btn btn-lg py-3 text-white fw-bold" 
                      style={{
                        background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                        border: 'none',
                        borderRadius: '12px',
                        boxShadow: '0 8px 25px rgba(79, 172, 254, 0.3)',
                        fontSize: '1.1rem'
                      }}
                      disabled={loading || loginAttempts >= 5}
                      whileHover={{ 
                        scale: 1.02,
                        boxShadow: '0 12px 30px rgba(79, 172, 254, 0.4)'
                      }}
                      whileTap={{ scale: 0.98 }}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Signing in...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-box-arrow-in-right me-2"></i>
                          Sign In
                        </>
                      )}
                    </motion.button>
                  </motion.div>

                  <motion.div 
                    className="text-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.9 }}
                  >
                    <p className="mb-0" style={{ color: '#6c757d' }}>
                      Don't have an account?{" "}
                      <motion.button
                        type="button"
                        className="btn btn-link text-decoration-none p-0 fw-semibold"
                        style={{ color: '#4facfe' }}
                        onClick={() => navigate("/register")}
                        whileHover={{ scale: 1.05 }}
                      >
                        Create account
                      </motion.button>
                    </p>
                  </motion.div>
                </form>
              </div>
              
              <div className="card-footer bg-transparent border-0 text-center py-4">
                <motion.button
                  type="button"
                  className="btn btn-light px-4 py-2"
                  style={{
                    borderRadius: '20px',
                    border: '2px solid #f1f3f4',
                    fontWeight: '600',
                    color: '#6c757d'
                  }}
                  onClick={() => navigate("/")}
                  whileHover={{ 
                    scale: 1.05,
                    borderColor: '#4facfe',
                    color: '#4facfe'
                  }}
                  whileTap={{ scale: 0.95 }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 1 }}
                >
                  <i className="bi bi-arrow-left me-2"></i>
                  Back to Home
                </motion.button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;