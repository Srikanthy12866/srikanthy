import React from "react";

/**
 * Reusable select dropdown component.
 * Accepts either string options (e.g. ["OPEN", "CLOSED"]) or { value, label, disabled } objects.
 */
export function Dropdown({
  id,
  name,
  label,
  value,
  onChange,
  options = [],
  placeholderOption,
  required = false,
  disabled = false,
  size,
  className = "",
  labelClassName = "form-label small fw-semibold",
  selectClassName = "form-select",
  ...rest
}) {
  const fieldId = id || name;
  const sizeClass = size ? `form-select-${size}` : "";
  const combinedSelectClass = [selectClassName, sizeClass].filter(Boolean).join(" ");

  return (
    <div className={className}>
      {label && (
        <label htmlFor={fieldId} className={labelClassName}>
          {label}
          {required && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      <select
        id={fieldId}
        name={name}
        className={combinedSelectClass}
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        {...rest}
      >
        {placeholderOption !== undefined && (
          <option value="">{placeholderOption}</option>
        )}
        {options.map((opt) => {
          const isObj = opt && typeof opt === "object";
          const optVal = isObj ? opt.value : opt;
          const optLabel = isObj ? opt.label : opt;
          const optDisabled = isObj ? Boolean(opt.disabled) : false;
          return (
            <option key={String(optVal)} value={optVal} disabled={optDisabled}>
              {optLabel}
            </option>
          );
        })}
      </select>
    </div>
  );
}

export default Dropdown;
