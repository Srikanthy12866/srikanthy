import React from "react";
import { Alert } from "react-bootstrap";
import { FiAlertCircle, FiCheckCircle, FiInfo } from "react-icons/fi";

/**
 * Reusable status alert banner wrapping react-bootstrap Alert with contextual icons.
 */
export function StatusAlert({
  show = true,
  variant = "info",
  message,
  children,
  onClose,
  dismissible = false,
  className = "mb-3",
  showIcon = true,
}) {
  if (!show || (!message && !children)) return null;

  const Icon =
    variant === "success"
      ? FiCheckCircle
      : variant === "danger" || variant === "warning"
        ? FiAlertCircle
        : FiInfo;

  return (
    <Alert
      variant={variant}
      dismissible={dismissible}
      onClose={onClose}
      className={className}
    >
      <div className="d-flex align-items-start gap-2">
        {showIcon && <Icon size={18} className="flex-shrink-0 mt-1" aria-hidden="true" />}
        <div className="flex-grow-1">
          {message}
          {children}
        </div>
      </div>
    </Alert>
  );
}

export default StatusAlert;
