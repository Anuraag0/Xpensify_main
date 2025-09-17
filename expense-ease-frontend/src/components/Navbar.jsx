//Navbar.jsx
import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Dialog from './Dialog';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const { addToast } = useToast();
  const { currentUser, logout } = useAuth();

  const handleLogout = () => {
    setShowLogoutDialog(true);
  };

  const confirmLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const handleNavigate = (path) => {
    navigate(path);
  };

  if (!currentUser) return null;

  return (
    <>
      {/* Vertical Sidebar */}
      <aside 
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: '280px',
          height: '100vh',
          backgroundColor: '#1e293b',
          backgroundImage: 'linear-gradient(180deg, #1e293b 0%, #334155 50%, #475569 100%)',
          zIndex: 9999,
          boxShadow: '4px 0 20px rgba(0,0,0,0.15)',
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid #334155'
        }}
      >
        {/* Header - Always Visible */}
        <div 
          className="d-flex align-items-center justify-content-center p-4"
          style={{
            borderBottom: '1px solid #475569',
            backgroundColor: 'rgba(30, 41, 59, 0.8)',
            backdropFilter: 'blur(10px)'
          }}
        >
          <div className="d-flex align-items-center text-white">
            <i className="bi bi-wallet2 fs-3 me-2" style={{ color: '#60a5fa' }}></i>
            <span className="fw-bold fs-4" style={{ 
              background: 'linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text'
            }}>Xpensify</span>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex-grow-1 py-3">
          <nav>
            <ul className="nav flex-column">
              <li className="nav-item">
                <button
                  className={`nav-link text-start w-100 border-0 bg-transparent text-white d-flex align-items-center px-3 py-2 ${
                    isActive('/dashboard') ? 'bg-primary bg-opacity-25 border-end border-3 border-primary' : ''
                  }`}
                  onClick={() => handleNavigate('/dashboard')}
                  style={{ borderRadius: 0 }}
                >
                  <i className="bi bi-speedometer2 fs-5"></i>
                  <span className="ms-3">Dashboard</span>
                </button>
              </li>

              {currentUser.role === 'Employee' && (
                <>
                  <li className="nav-item">
                    <button
                      className={`nav-link text-start w-100 border-0 bg-transparent text-white d-flex align-items-center px-3 py-2 ${
                        isActive('/submit-expense') ? 'bg-primary bg-opacity-25 border-end border-3 border-primary' : ''
                      }`}
                      onClick={() => handleNavigate('/submit-expense')}
                      style={{ borderRadius: 0 }}
                    >
                      <i className="bi bi-receipt-cutoff fs-5"></i>
                      <span className="ms-3">Submit Expense</span>
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      className={`nav-link text-start w-100 border-0 bg-transparent text-white d-flex align-items-center px-3 py-2 ${
                        isActive('/request-tracker') ? 'bg-primary bg-opacity-25 border-end border-3 border-primary' : ''
                      }`}
                      onClick={() => handleNavigate('/request-tracker')}
                      style={{ borderRadius: 0 }}
                    >
                      <i className="bi bi-graph-up fs-5"></i>
                      <span className="ms-3">Request Tracker</span>
                    </button>
                  </li>
                </>
              )}

              {currentUser.role === 'Manager' && (
                <>
                  <li className="nav-item">
                    <button
                      className={`nav-link text-start w-100 border-0 bg-transparent text-white d-flex align-items-center px-3 py-2 ${
                        isActive('/pending-expenses') ? 'bg-primary bg-opacity-25 border-end border-3 border-primary' : ''
                      }`}
                      onClick={() => handleNavigate('/pending-expenses')}
                      style={{ borderRadius: 0 }}
                    >
                      <i className="bi bi-clipboard-data fs-5"></i>
                      <span className="ms-3">Pending Approvals</span>
                    </button>
                  </li>
                  <li className="nav-item">
                    <button
                      className={`nav-link text-start w-100 border-0 bg-transparent text-white d-flex align-items-center px-3 py-2 ${
                        isActive('/approved-expenses') ? 'bg-primary bg-opacity-25 border-end border-3 border-primary' : ''
                      }`}
                      onClick={() => handleNavigate('/approved-expenses')}
                      style={{ borderRadius: 0 }}
                    >
                      <i className="bi bi-check2-circle fs-5"></i>
                      <span className="ms-3">Approved Expenses</span>
                    </button>
                  </li>
                </>
              )}

              {currentUser.role === 'Finance' && (
                <>
                  <li className="nav-item">
                    <button
                      className={`nav-link text-start w-100 border-0 bg-transparent text-white d-flex align-items-center px-3 py-2 ${
                        isActive('/finance-dashboard') ? 'bg-primary bg-opacity-25 border-end border-3 border-primary' : ''
                      }`}
                      onClick={() => handleNavigate('/finance-dashboard')}
                      style={{ borderRadius: 0 }}
                    >
                      <i className="bi bi-cash-coin fs-5"></i>
                      <span className="ms-3">Finance Dashboard</span>
                    </button>
                  </li>
                </>
              )}
            </ul>
          </nav>
        </div>

        {/* User Profile Section */}
        <div className="border-top border-secondary p-3">
          <div className="dropdown dropup w-100">
            <button
              className="btn btn-link text-white text-decoration-none d-flex align-items-center w-100 p-0"
              type="button"
              id="userDropdown"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <div 
                className="d-flex align-items-center justify-content-center rounded-circle me-2"
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)', width: '40px', height: '40px' }}
              >
                <span className="fw-bold">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </span>
              </div>
              <div className="text-start flex-grow-1">
                <div className="fw-semibold">{currentUser.name}</div>
                <small className="text-white-50">{currentUser.role}</small>
              </div>
              <i className="bi bi-three-dots-vertical ms-auto"></i>
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow border-0 mb-2" 
                style={{ borderRadius: '8px', minWidth: '200px' }}>
              <li className="dropdown-header bg-light py-3">
                <strong className="d-block">{currentUser.name}</strong>
                <small className="text-muted d-block">{currentUser.role}</small>
                <small className="text-muted d-block">{currentUser.email}</small>
              </li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button 
                  className="dropdown-item text-danger d-flex align-items-center" 
                  onClick={handleLogout}
                >
                  <i className="bi bi-power me-2"></i>
                  <span>Logout</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      <Dialog
        show={showLogoutDialog}
        title="Confirm Logout"
        message="Are you sure you want to log out?"
        type="warning"
        confirmLabel="Logout"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutDialog(false)}
      />
    </>
  );
};

export default Navbar;