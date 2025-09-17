//Toast.jsx
import React, { useState, useEffect } from 'react';

const Toast = ({ message, type = 'info', duration = 3000, onClose }) => {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShow(false);
      onClose?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success': return 'bi-check-circle-fill';
      case 'error': return 'bi-exclamation-circle-fill';
      case 'warning': return 'bi-exclamation-triangle-fill';
      default: return 'bi-info-circle-fill';
    }
  };

  const getColorClass = () => {
    switch (type) {
      case 'success': return 'bg-success';
      case 'error': return 'bg-danger';
      case 'warning': return 'bg-warning';
      default: return 'bg-info';
    }
  };

  if (!show) return null;

  const getBackgroundColor = () => {
    switch (type) {
      case 'success': return '#198754';
      case 'error': return '#dc3545';
      case 'warning': return '#ffc107';
      default: return '#0dcaf0';
    }
  };

  return (
    <div
      className="position-fixed top-0 end-0 m-3"
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      style={{ 
        zIndex: 9999,
        minWidth: '300px',
        backgroundColor: getBackgroundColor(),
        color: 'white',
        borderRadius: '0.375rem',
        padding: '0.75rem 1rem',
        boxShadow: '0 0.5rem 1rem rgba(0, 0, 0, 0.15)',
        border: 'none',
        opacity: 1,
        display: 'block'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <i className={`bi ${getIcon()}`} style={{ fontSize: '1.2rem' }}></i>
        <div style={{ flex: 1, fontSize: '0.95rem', fontWeight: '500' }}>{message}</div>
        <button
          type="button"
          style={{
            background: 'none',
            border: 'none',
            color: 'white',
            fontSize: '1.2rem',
            cursor: 'pointer',
            padding: '0',
            marginLeft: '1rem'
          }}
          aria-label="Close"
          onClick={() => {
            setShow(false);
            onClose?.();
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
};

export const ToastContainer = ({ toasts = [], onDismiss }) => {
  return (
    <div style={{ 
      position: 'fixed', 
      top: '1rem', 
      right: '1rem', 
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: '0.5rem'
    }}>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => onDismiss?.(toast.id)}
        />
      ))}
    </div>
  );
};

export default Toast;