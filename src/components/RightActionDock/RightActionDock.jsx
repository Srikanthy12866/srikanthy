import React, { useState } from "react";
import "./style.css";
import { Link } from "react-router-dom";
import { Spinner } from "react-bootstrap";
import {
  FiPackage,
  FiBriefcase,
  FiLifeBuoy,
  FiList,
  FiFileText,
  FiDownload,
} from "react-icons/fi";
import { triggerResumeDownload } from "../../utils/getResume";

export const RightActionDock = () => {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await triggerResumeDownload("Srikanth_Yepalagunta_Resume.pdf");
    } finally {
      setTimeout(() => setDownloading(false), 1500);
    }
  };

  return (
    <aside className="right-action-dock" aria-label="Action Hub">
      <div className="right-glass-rail">
        {/* 1. Products */}
        <Link
          to="/products"
          className="action-btn"
          title="Go Seeker & Products"
          aria-label="Products"
        >
          <FiPackage className="action-icon" />
          <span className="action-tooltip">Products</span>
        </Link>

        {/* 2. Commercial Desk (standalone) */}
        <Link
          to="/contact?tab=collab"
          className="action-btn"
          title="Commercial Desk & Partnerships"
          aria-label="Commercial Desk"
        >
          <FiBriefcase className="action-icon" />
          <span className="action-tooltip">Commercial Desk</span>
        </Link>

        {/* 4. Submit Ticket (standalone) */}
        <Link
          to="/contact?tab=ticket"
          className="action-btn"
          title="Submit Issue Ticket"
          aria-label="Submit Ticket"
        >
          <FiLifeBuoy className="action-icon text-warning" />
          <span className="action-tooltip">Submit Ticket</span>
        </Link>

        {/* 5. Ticket Registry (standalone) */}
        <Link
          to="/contact?tab=registry"
          className="action-btn"
          title="Ticket Registry & Status"
          aria-label="Ticket Registry"
        >
          <FiList className="action-icon" />
          <span className="action-tooltip">Ticket Registry</span>
        </Link>

        {/* 6. File Grievance (standalone) */}
        <Link
          to="/contact?tab=grievance"
          className="action-btn"
          title="File Grievance"
          aria-label="File Grievance"
        >
          <FiFileText className="action-icon" style={{ color: "#991b1b" }} />
          <span className="action-tooltip">File Grievance</span>
        </Link>

        {/* 7. Download Resume */}
        <button
          type="button"
          className={`action-btn resume-btn ${downloading ? "downloading" : ""}`}
          onClick={handleDownload}
          disabled={downloading}
          aria-busy={downloading}
          title="Download Resume (PDF)"
          aria-label="Download Resume"
        >
          {downloading ? <Spinner animation="border" size="sm" /> : <FiDownload className="action-icon" />}
          <span className="action-tooltip">
            {downloading ? "Downloading PDF…" : "Download Resume"}
          </span>
        </button>
      </div>
    </aside>
  );
};
