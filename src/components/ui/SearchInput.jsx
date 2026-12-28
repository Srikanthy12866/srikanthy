import React from "react";
import { FiSearch } from "react-icons/fi";

/**
 * Reusable search input with leading search icon.
 */
export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  ariaLabel = "Search",
  className = "position-relative",
  inputClassName = "form-control ps-5",
  iconClassName = "position-absolute top-50 start-0 translate-middle-y ms-3 opacity-75",
  ...rest
}) {
  return (
    <div className={className}>
      <FiSearch className={iconClassName} aria-hidden="true" />
      <input
        type="search"
        className={inputClassName}
        placeholder={placeholder}
        aria-label={ariaLabel}
        value={value}
        onChange={onChange}
        {...rest}
      />
    </div>
  );
}

export default SearchInput;
