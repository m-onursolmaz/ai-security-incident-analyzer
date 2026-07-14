function ErrorMessage({ message, onDismiss }) {
  if (!message) return null;

  return (
    <div className="error-message" role="alert">
      <span className="error-message__text">{message}</span>
      {onDismiss && (
        <button type="button" className="error-message__close" onClick={onDismiss} aria-label="Hatayı kapat">
          ×
        </button>
      )}
    </div>
  );
}

export default ErrorMessage;
