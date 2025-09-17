//Dialog.jsx
import React from 'react';

const Dialog = ({
  show,
  title,
  message,
  type = 'info',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  confirmButtonClass,
  onConfirm,
  onCancel,
  input,
  inputLabel,
  inputPlaceholder,
  inputValue = '',
  inputError = '',
  isProcessing = false
}) => {
  const [value, setValue] = React.useState(inputValue);

  React.useEffect(() => {
    if (show) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }

    return () => {
      document.body.classList.remove('modal-open');
    };
  }, [show]);

  if (!show) return null;

  const getIcon = () => {
    switch (type) {
      case 'success': return 'bi-check-circle text-success';
      case 'error': return 'bi-exclamation-circle text-danger';
      case 'warning': return 'bi-exclamation-triangle text-warning';
      default: return 'bi-info-circle text-primary';
    }
  };

  const getButtonClass = () => {
    if (confirmButtonClass) {
      return confirmButtonClass; // Use custom class if provided
    }
    
    switch (type) {
      case 'success': return 'btn-success';
      case 'error': return 'btn-danger';
      case 'warning': return 'btn-warning';
      default: return 'btn-primary';
    }
  };

  const handleConfirm = () => {
    if (input) {
      onConfirm?.(value);
    } else {
      onConfirm?.();
    }
  };

  return (
    <>
      <div className="modal fade show" style={{ display: 'block', zIndex: 10000 }}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow">
            <div className="modal-header border-0 pb-0">
              <h5 className="modal-title d-flex align-items-center">
                <i className={`bi ${getIcon()} fs-4 me-2`}></i>
                {title}
              </h5>
              <button
                type="button"
                className="btn-close"
                onClick={onCancel}
                disabled={isProcessing}
              />
            </div>
            <div className="modal-body pt-3">
              <p className="mb-0">{message}</p>
              {input && (
                <div className="mt-3">
                  <label className="form-label">{inputLabel}</label>
                  <input
                    type="text"
                    className={`form-control ${inputError ? 'is-invalid' : ''}`}
                    placeholder={inputPlaceholder}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    autoFocus
                  />
                  {inputError && (
                    <div className="invalid-feedback">{inputError}</div>
                  )}
                </div>
              )}
            </div>
            <div className="modal-footer border-0 pt-0">
              <button
                type="button"
                className="btn btn-light"
                onClick={onCancel}
                disabled={isProcessing}
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                className={`btn ${getButtonClass()}`}
                onClick={handleConfirm}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Processing...
                  </>
                ) : (
                  confirmLabel
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" style={{ zIndex: 9999 }}></div>
    </>
  );
};

export default Dialog;