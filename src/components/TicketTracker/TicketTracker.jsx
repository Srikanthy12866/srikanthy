import React, { useState } from "react";
import { Spinner } from "react-bootstrap";
import "./style.css";
import { FiSearch, FiCheckCircle, FiClock, FiAlertCircle, FiTag } from "react-icons/fi";
import { validateTicketCode } from "../../utils/validation";
import { fetchWithTimeout, safeParseJson, extractApiErrorMessage } from "../../utils/httpClient";

import { DR_GATEWAY_URL } from "../../utils/serviceUrls";

const BACKEND_URL = import.meta.env?.VITE_BACKEND_URL || DR_GATEWAY_URL;

export const TicketTracker = () => {
  const [ticketCode, setTicketCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [error, setError] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (loading) return;

    const check = validateTicketCode(ticketCode);
    if (!check.valid) {
      setTicket(null);
      setError(check.error);
      return;
    }

    setLoading(true);
    setError(null);
    setTicket(null);

    try {
      const res = await fetchWithTimeout(`${BACKEND_URL}/api/tickets/track/${encodeURIComponent(check.value)}`);
      const data = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(
          res.status === 404
            ? "No ticket found with this reference code."
            : extractApiErrorMessage(data, "Failed to retrieve ticket status.", res.status)
        );
      }
      if (!data || !data.ticketCode) {
        throw new Error("Invalid ticket response received from server.");
      }
      setTicket(data);
    } catch (err) {
      setError(err.message || "Failed to retrieve ticket status.");
    } finally {
      setLoading(false);
    }
  };

  const getStepStatus = (status, stepName) => {
    const order = ["OPEN", "TRIAGED", "IN_PROGRESS", "RESOLVED", "CLOSED"];
    const currentIndex = order.indexOf(status?.toUpperCase() || "OPEN");
    const stepIndex = order.indexOf(stepName);

    if (currentIndex >= stepIndex) return "completed";
    if (currentIndex === stepIndex - 1) return "current";
    return "pending";
  };

  return (
    <div className="ticket-tracker-card">
      <div className="tracker-header">
        <span className="tracker-tag">
          <FiTag className="me-1" /> LIVE ISSUE &amp; TICKET TRACKER
        </span>
        <h3 className="tracker-title">Track Support Ticket Status</h3>
        <p className="tracker-subtitle">
          Enter your reference code (e.g. <code>TICK-9021</code>) to track real-time resolution progress from our backend.
        </p>
      </div>

      <form onSubmit={handleTrack} className="tracker-form">
        <div className="tracker-input-group">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Enter ticket code (e.g. TICK-9021)..."
            aria-label="Ticket reference code"
            maxLength={32}
            value={ticketCode}
            onChange={(e) => setTicketCode(e.target.value)}
            className="tracker-input"
          />
          <button
            type="submit"
            className="tracker-submit-btn d-inline-flex align-items-center gap-2"
            disabled={loading || !ticketCode.trim()}
          >
            {loading && <Spinner animation="border" size="sm" />}
            <span>{loading ? "Searching…" : "Track Status"}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="tracker-error-alert" role="alert">
          <FiAlertCircle className="me-2 flex-shrink-0" /> {error}
        </div>
      )}

      {ticket && (
        <div className="ticket-result-box">
          <div className="ticket-result-header">
            <div>
              <span className="ticket-ref-code">{ticket.ticketCode}</span>
              <h4 className="ticket-title-display">{ticket.title}</h4>
            </div>
            <div className="ticket-badges">
              <span className={`priority-pill priority-${(ticket.priority || "MEDIUM").toLowerCase()}`}>
                {ticket.priority || "MEDIUM"}
              </span>
              <span className="source-pill">{ticket.appSource || "Go-Seek"}</span>
            </div>
          </div>

          {/* Stepper Timeline */}
          <div className="ticket-stepper">
            <div className={`step-node ${getStepStatus(ticket.status, "OPEN")}`}>
              <div className="step-dot"><FiCheckCircle /></div>
              <span>Submitted</span>
            </div>
            <div className="step-line"></div>
            <div className={`step-node ${getStepStatus(ticket.status, "IN_PROGRESS")}`}>
              <div className="step-dot"><FiClock /></div>
              <span>In Progress</span>
            </div>
            <div className="step-line"></div>
            <div className={`step-node ${getStepStatus(ticket.status, "RESOLVED")}`}>
              <div className="step-dot"><FiCheckCircle /></div>
              <span>Resolved</span>
            </div>
          </div>

          <div className="ticket-meta-grid">
            <div>
              <span>Current Status</span>
              <strong className="status-highlight">{ticket.status}</strong>
            </div>
            <div>
              <span>Submitted By</span>
              <strong>{ticket.userName || "User"} ({ticket.userEmail})</strong>
            </div>
            <div>
              <span>Created Timestamp</span>
              <strong>{ticket.createdAt ? new Date(ticket.createdAt).toLocaleString() : "Recently"}</strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketTracker;
