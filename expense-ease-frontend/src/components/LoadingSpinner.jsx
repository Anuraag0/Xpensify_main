// LoadingSpinner.jsx
import React from 'react';

const LoadingSpinner = ({ size = "medium", center = true, message = "Loading..." }) => {
  const spinnerSizes = {
    small: {
      width: "1rem",
      height: "1rem",
      borderWidth: "0.15em"
    },
    medium: {
      width: "2rem",
      height: "2rem",
      borderWidth: "0.25em"
    },
    large: {
      width: "3rem",
      height: "3rem",
      borderWidth: "0.3em"
    }
  };

  const styles = spinnerSizes[size] || spinnerSizes.medium;

  return (
    <div className={`d-flex align-items-center gap-3 ${center ? 'justify-content-center' : ''}`}>
      <div
        className="spinner-border text-primary"
        role="status"
        style={styles}
      >
        <span className="visually-hidden">{message}</span>
      </div>
      {message && <div className="text-muted">{message}</div>}
    </div>
  );
};

export default LoadingSpinner;