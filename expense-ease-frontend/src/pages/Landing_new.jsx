// Landing.jsx - Modern Design with Enhanced UI
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

const Landing = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) {
      navigate("/dashboard", { replace: true });
    }

    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [navigate]);

  // Animation variants
  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.6 } }
  };
  
  const staggerContainer = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };
  
  const cardAnimation = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  return (
    <div className="min-vh-100 d-flex flex-column" style={{
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      position: 'relative'
    }}>
      {/* Animated background elements */}
      <div className="position-absolute w-100 h-100" style={{ 
        background: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.05"%3E%3Ccircle cx="30" cy="30" r="4"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
        zIndex: 1
      }} />
      
      {/* Navigation */}
      <motion.nav 
        className={`navbar navbar-expand-lg navbar-dark fixed-top`}
        style={{ 
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          backdropFilter: scrolled ? 'blur(20px)' : 'none',
          backgroundColor: scrolled ? 'rgba(44, 44, 84, 0.9)' : 'transparent',
          borderBottom: scrolled ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
          zIndex: 1000
        }}
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <div className="container">
          <motion.a 
            className="navbar-brand fw-bold d-flex align-items-center" 
            href="/"
            style={{ fontSize: '1.5rem' }}
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <motion.div
              className="me-3 p-2 rounded-circle d-flex align-items-center justify-content-center"
              style={{ 
                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                width: '40px',
                height: '40px'
              }}
              animate={{ 
                rotate: [0, 360],
                scale: [1, 1.1, 1]
              }}
              transition={{ 
                duration: 2,
                repeat: Infinity,
                repeatDelay: 3
              }}
            >
              <i className="bi bi-credit-card-2-back text-white"></i>
            </motion.div>
            <span style={{ 
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              fontWeight: '800'
            }}>ExpenseEase</span>
          </motion.a>
          
          <motion.div 
            className="d-flex"
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <motion.button 
              className="btn btn-outline-light me-3 px-4" 
              onClick={() => navigate("/login")}
              style={{
                borderRadius: '25px',
                borderWidth: '2px',
                fontWeight: '600'
              }}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
            >
              <i className="bi bi-box-arrow-in-right me-2"></i>
              Sign In
            </motion.button>
            <motion.button 
              className="btn text-white px-4" 
              style={{
                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                border: 'none',
                borderRadius: '25px',
                fontWeight: '600',
                boxShadow: '0 4px 15px rgba(245, 87, 108, 0.3)'
              }}
              onClick={() => navigate("/register")}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
            >
              <i className="bi bi-person-plus-fill me-2"></i>
              Get Started
            </motion.button>
          </motion.div>
        </div>
      </motion.nav>

      {/* Hero Section */}
      <motion.div 
        className="flex-grow-1 d-flex align-items-center position-relative" 
        style={{
          minHeight: '100vh',
          paddingTop: '80px',
          zIndex: 2
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <div className="container py-5">
          <div className="row align-items-center py-5">
            <motion.div 
              className="col-lg-6 text-white"
              variants={fadeIn}
              initial="initial"
              animate="animate"
            >
              <motion.span
                className="badge mb-4 px-4 py-2"
                style={{ 
                  background: 'linear-gradient(135deg, rgba(79, 172, 254, 0.2) 0%, rgba(0, 242, 254, 0.2) 100%)',
                  backdropFilter: 'blur(20px)',
                  color: 'white',
                  borderRadius: '25px',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  fontSize: '0.9rem',
                  fontWeight: '600'
                }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
              >
                <i className="bi bi-lightning-charge-fill me-2"></i>
                Next-Gen Expense Management
              </motion.span>
              
              <motion.h1 
                className="display-3 fw-bold mb-4"
                style={{ lineHeight: '1.2' }}
                variants={fadeIn}
                initial="initial"
                animate="animate"
                transition={{ delay: 0.2 }}
              >
                Transform Your <br/>
                <span style={{ 
                  background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  fontWeight: '800'
                }}>Expense Workflow</span>
              </motion.h1>
              
              <motion.p 
                className="lead mb-5 opacity-90"
                style={{ fontSize: '1.25rem', lineHeight: '1.6' }}
                variants={fadeIn}
                initial="initial"
                animate="animate"
                transition={{ delay: 0.3 }}
              >
                Revolutionize how you handle expenses with AI-powered automation, 
                real-time approvals, and seamless reimbursement tracking. 
                Built for modern businesses that value efficiency.
              </motion.p>
              
              <motion.div 
                className="d-flex gap-4 flex-wrap mb-5"
                variants={fadeIn}
                initial="initial"
                animate="animate"
                transition={{ delay: 0.4 }}
              >
                <motion.button 
                  className="btn btn-lg px-5 py-3 text-white fw-bold"
                  style={{
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    border: 'none',
                    borderRadius: '30px',
                    boxShadow: '0 8px 25px rgba(245, 87, 108, 0.4)',
                    fontSize: '1.1rem'
                  }}
                  onClick={() => navigate("/register")}
                  whileHover={{ 
                    scale: 1.05, 
                    y: -3
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  <i className="bi bi-rocket-takeoff-fill me-2"></i>
                  Start Free Trial
                </motion.button>
                
                <motion.button 
                  className="btn btn-lg btn-outline-light px-5 py-3 fw-bold"
                  style={{
                    borderRadius: '30px',
                    borderWidth: '2px',
                    fontSize: '1.1rem'
                  }}
                  onClick={() => navigate("/login")}
                  whileHover={{ scale: 1.05, y: -3 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <i className="bi bi-play-circle-fill me-2"></i>
                  Watch Demo
                </motion.button>
              </motion.div>

              {/* Feature highlights */}
              <motion.div 
                className="row g-4"
                variants={staggerContainer}
                initial="initial"
                animate="animate"
                transition={{ delay: 0.6 }}
              >
                <motion.div 
                  className="col-md-4"
                  variants={cardAnimation}
                >
                  <div className="d-flex align-items-center text-white-50">
                    <div className="p-2 rounded-circle me-3"
                         style={{ background: 'rgba(0, 212, 170, 0.2)' }}>
                      <i className="bi bi-check-circle-fill" style={{ color: '#00d4aa' }}></i>
                    </div>
                    <span>Instant Approvals</span>
                  </div>
                </motion.div>
                <motion.div 
                  className="col-md-4"
                  variants={cardAnimation}
                >
                  <div className="d-flex align-items-center text-white-50">
                    <div className="p-2 rounded-circle me-3"
                         style={{ background: 'rgba(79, 172, 254, 0.2)' }}>
                      <i className="bi bi-shield-fill-check" style={{ color: '#4facfe' }}></i>
                    </div>
                    <span>Secure & Compliant</span>
                  </div>
                </motion.div>
                <motion.div 
                  className="col-md-4"
                  variants={cardAnimation}
                >
                  <div className="d-flex align-items-center text-white-50">
                    <div className="p-2 rounded-circle me-3"
                         style={{ background: 'rgba(240, 147, 251, 0.2)' }}>
                      <i className="bi bi-graph-up-arrow" style={{ color: '#f093fb' }}></i>
                    </div>
                    <span>Real-time Analytics</span>
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Hero Image/Animation */}
            <motion.div 
              className="col-lg-6"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
            >
              <div className="position-relative">
                {/* Floating cards animation */}
                <motion.div 
                  className="card shadow-lg position-absolute"
                  style={{
                    width: '280px',
                    top: '20px',
                    left: '20px',
                    zIndex: 3,
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(20px)',
                    borderRadius: '20px'
                  }}
                  animate={{ 
                    y: [0, -10, 0],
                    rotate: [0, 1, 0]
                  }}
                  transition={{ 
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                >
                  <div className="card-body p-4">
                    <div className="d-flex align-items-center mb-3">
                      <div className="rounded-circle me-3 p-2"
                           style={{ background: 'linear-gradient(135deg, #00d4aa 0%, #00f2fe 100%)' }}>
                        <i className="bi bi-receipt text-white"></i>
                      </div>
                      <div>
                        <h6 className="mb-1">Expense Submitted</h6>
                        <small className="text-muted">2 minutes ago</small>
                      </div>
                    </div>
                    <p className="text-muted small mb-2">Hotel accommodation - Business trip</p>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="h5 mb-0">$450.00</span>
                      <span className="badge" style={{ background: 'linear-gradient(135deg, #00d4aa 0%, #a8edea 100%)' }}>
                        Approved
                      </span>
                    </div>
                  </div>
                </motion.div>

                <motion.div 
                  className="card shadow-lg position-absolute"
                  style={{
                    width: '260px',
                    top: '140px',
                    right: '0px',
                    zIndex: 2,
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(20px)',
                    borderRadius: '20px'
                  }}
                  animate={{ 
                    y: [0, 10, 0],
                    rotate: [0, -1, 0]
                  }}
                  transition={{ 
                    duration: 2.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.5
                  }}
                >
                  <div className="card-body p-4">
                    <div className="d-flex align-items-center mb-3">
                      <div className="rounded-circle me-3 p-2"
                           style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>
                        <i className="bi bi-credit-card text-white"></i>
                      </div>
                      <div>
                        <h6 className="mb-1">Payment Processed</h6>
                        <small className="text-muted">5 minutes ago</small>
                      </div>
                    </div>
                    <p className="text-muted small mb-2">Reimbursement transferred to account</p>
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="h5 mb-0">$1,250.00</span>
                      <span className="badge" style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}>
                        Completed
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* Features Section */}
      <motion.section 
        className="py-5"
        style={{ background: 'rgba(255, 255, 255, 0.1)', zIndex: 2 }}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <div className="container py-5">
          <motion.div 
            className="text-center mb-5"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="display-5 fw-bold text-white mb-4">
              Why Choose <span style={{ 
                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent'
              }}>ExpenseEase</span>?
            </h2>
            <p className="lead text-white-50 mx-auto" style={{ maxWidth: '600px' }}>
              Built for modern businesses, designed for exceptional user experience
            </p>
          </motion.div>

          <div className="row g-4">
            {[
              {
                icon: 'bi-lightning-charge-fill',
                title: 'Lightning Fast',
                description: 'Process expenses in seconds with our AI-powered automation',
                gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
              },
              {
                icon: 'bi-shield-check-fill',
                title: 'Bank-Grade Security',
                description: 'Enterprise-level security with advanced encryption protocols',
                gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
              },
              {
                icon: 'bi-graph-up-arrow',
                title: 'Smart Analytics',
                description: 'Gain insights with comprehensive reporting and analytics',
                gradient: 'linear-gradient(135deg, #00d4aa 0%, #a8edea 100%)'
              }
            ].map((feature, index) => (
              <motion.div 
                key={index}
                className="col-lg-4"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
              >
                <div className="card h-100 border-0 shadow-lg"
                     style={{
                       background: 'rgba(255, 255, 255, 0.1)',
                       backdropFilter: 'blur(20px)',
                       borderRadius: '20px'
                     }}>
                  <div className="card-body p-4 text-center">
                    <div className="mb-4">
                      <div className="rounded-circle d-inline-flex align-items-center justify-content-center p-3"
                           style={{
                             background: feature.gradient,
                             width: '80px',
                             height: '80px'
                           }}>
                        <i className={`bi ${feature.icon} fs-2 text-white`}></i>
                      </div>
                    </div>
                    <h4 className="text-white mb-3">{feature.title}</h4>
                    <p className="text-white-50">{feature.description}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* CTA Section */}
      <motion.section 
        className="py-5"
        style={{ zIndex: 2 }}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <div className="container py-5 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="display-5 fw-bold text-white mb-4">
              Ready to Transform Your Expense Management?
            </h2>
            <p className="lead text-white-50 mb-5 mx-auto" style={{ maxWidth: '600px' }}>
              Join thousands of companies already using ExpenseEase to streamline their processes
            </p>
            <motion.button 
              className="btn btn-lg px-5 py-3 text-white fw-bold"
              style={{
                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                border: 'none',
                borderRadius: '30px',
                boxShadow: '0 8px 25px rgba(245, 87, 108, 0.4)',
                fontSize: '1.2rem'
              }}
              onClick={() => navigate("/register")}
              whileHover={{ 
                scale: 1.05, 
                y: -3
              }}
              whileTap={{ scale: 0.95 }}
            >
              <i className="bi bi-rocket-takeoff-fill me-2"></i>
              Get Started Today
            </motion.button>
          </motion.div>
        </div>
      </motion.section>
    </div>
  );
};

export default Landing;
