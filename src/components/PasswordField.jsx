import React, { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

/**
 * Accessible theme-aware password input with Show/Hide toggle.
 */
export function PasswordField({
  id,
  className = "form-control",
  value,
  onChange,
  placeholder = "••••••••",
  autoComplete = "current-password",
  minLength,
  maxLength = 128,
  disabled = false,
  required = true,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="position-relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        className={className}
        style={{ paddingRight: "2.5rem" }}
        placeholder={placeholder}
        autoComplete={autoComplete}
        minLength={minLength}
        maxLength={maxLength}
        value={value}
        onChange={onChange}
        disabled={disabled}
        required={required}
      />
      <button
        type="button"
        className="password-toggle-btn position-absolute top-50 end-0 translate-middle-y me-2 border-0 bg-transparent text-muted p-1 d-inline-flex align-items-center justify-content-center"
        style={{ cursor: "pointer", zIndex: 2 }}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        disabled={disabled}
        tabIndex={-1}
      >
        {visible ? <FiEyeOff size={15} /> : <FiEye size={15} />}
      </button>
    </div>
  );
}

export default PasswordField;
