import React from "react";
import { Link } from "react-router-dom";
import "./style.css";

export default function LegalFooter() {
  return (
    <footer className="site-legal-footer" aria-label="Legal and Compliance Links">
      <div className="site-legal-footer-inner">
        <span className="site-legal-copy">© {new Date().getFullYear()} Yepalagunta Srikanth</span>
        <nav className="site-legal-links" aria-label="Policies">
          <Link to="/terms">Terms &amp; Conditions</Link>
          <span aria-hidden="true">·</span>
          <Link to="/privacy">Privacy Policy</Link>
          <span aria-hidden="true">·</span>
          <Link to="/refund-policy">Refund Policy</Link>
          <span aria-hidden="true">·</span>
          <Link to="/support/goseek">Software Support</Link>
          <span aria-hidden="true">·</span>
          <Link to="/contact">Contact Us</Link>
        </nav>
      </div>
    </footer>
  );
}
