import React from "react";
import { Button, Spinner } from "react-bootstrap";

/**
 * Reusable action/submit button with built-in loading Spinner and icon support.
 */
export function ActionButton({
  loading = false,
  loadingText,
  disabled = false,
  icon = null,
  children,
  variant = "primary",
  size,
  type = "button",
  className = "",
  ...rest
}) {
  return (
    <Button
      type={type}
      variant={variant}
      size={size}
      disabled={disabled || loading}
      className={className}
      {...rest}
    >
      {loading ? (
        <>
          <Spinner animation="border" size="sm" className="me-2" />
          {loadingText || children}
        </>
      ) : (
        <>
          {icon && <span className="me-2 d-inline-flex align-items-center">{icon}</span>}
          {children}
        </>
      )}
    </Button>
  );
}

export default ActionButton;
