import React from "react";

/**
 * Reusable form field component supporting text/email/number inputs and textareas.
 * Preserves standard Bootstrap / custom classes, labels, helper text, and accessibility attributes.
 */
export function FormField({
  id,
  name,
  label,
  type = "text",
  as = "input",
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  readOnly = false,
  rows = 4,
  helpText,
  error,
  className = "",
  labelClassName = "form-label small fw-semibold",
  inputClassName = "form-control",
  ...rest
}) {
  const fieldId = id || name;
  const controlClass = [inputClassName, error ? "is-invalid" : ""].filter(Boolean).join(" ");

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className={labelClassName}>
          {label}
          {required && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      {as === "textarea" ? (
        <textarea
          id={fieldId}
          name={name}
          className={controlClass}
          rows={rows}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          {...rest}
        />
      ) : (
        <input
          id={fieldId}
          name={name}
          type={type}
          className={controlClass}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          {...rest}
        />
      )}
      {error && <div className="invalid-feedback d-block">{error}</div>}
      {!error && helpText && <div className="form-text small opacity-75">{helpText}</div>}
    </div>
  );
}

export default FormField;
