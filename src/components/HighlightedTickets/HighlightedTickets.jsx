import React, { useState, useEffect, useCallback } from "react";
import { Modal, Spinner } from "react-bootstrap";
import { FiAlertTriangle, FiBookmark, FiRefreshCw, FiClock, FiCheckCircle, FiTag } from "react-icons/fi";
import { contactConfig } from "../../content_option";
import { fetchWithTimeout, safeParseJson } from "../../utils/httpClient";
import "./style.css";

export const HighlightedTickets = ({
  source = "",
  title = "",
  compact = false,
  showEmptyState = false,
  refreshTrigger = 0,
}) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHighlighted = useCallback(async () => {
    setLoading(true);
    try {
      const url = source
        ? `${contactConfig.highlightedTicketsEndpoint}?source=${encodeURIComponent(source)}`
        : contactConfig.highlightedTicketsEndpoint;
      const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } }, 15000);
      if (!res.ok) {
        setItems([]);
        return;
      }
      const data = await safeParseJson(res);
      setItems(Array.isArray(data) ? data : Array.isArray(data?.value) ? data.value : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [source]);

  useEffect(() => {
    loadHighlighted();
  }, [loadHighlighted, refreshTrigger]);

  if (loading && compact && !showEmptyState) return null;
  if (!loading && items.length === 0 && !showEmptyState) return null;

  const heading = title || (source ? `${source} — Top Issues & Top Noted` : "Top Issues & Top Noted");

  return (
    <section className={`highlighted-tickets-panel ${compact ? "compact" : ""}`} aria-label={heading}>
      <div className="highlighted-header">
        <div className="highlighted-title-wrap">
          <span className="highlighted-live-pill">
            <FiAlertTriangle size={13} /> PINNED BY ADMIN
          </span>
          <h4 className="highlighted-heading">{heading}</h4>
          <p className="highlighted-sub">
            Key issues, notable items, and resolution versions highlighted by administrators.
          </p>
        </div>
        <button
          type="button"
          className="highlighted-refresh-btn"
          onClick={loadHighlighted}
          disabled={loading}
          title="Refresh highlighted tickets"
        >
          {loading ? <Spinner animation="border" size="sm" /> : <FiRefreshCw size={14} />}
          <span>{loading ? "Refreshing…" : "Refresh"}</span>
        </button>
      </div>

      {loading ? (
        <div className="highlighted-loading d-flex align-items-center gap-2" role="status">
          <Spinner animation="border" size="sm" />
          <span>Loading highlighted issues…</span>
        </div>
      ) : items.length === 0 ? (
        <div className="highlighted-empty-state">
          <FiCheckCircle size={24} className="mb-2 text-success" />
          <div>No Top Issues or Top Noted tickets are currently pinned for {source || "this project"}.</div>
        </div>
      ) : (
        <div className="highlighted-grid">
          {items.map((item) => {
            const isTopNoted = item.highlightLabel === "TOP_NOTED";
            const isResolved = ["RESOLVED", "CLOSED"].includes((item.status || "").toUpperCase());
            return (
              <article
                key={item.id || item.ticketCode}
                className={`highlighted-card ${isTopNoted ? "is-noted" : "is-issue"}`}
              >
                <div className="highlighted-card-top">
                  <span className={`highlight-ribbon ${isTopNoted ? "noted" : "issue"}`}>
                    {isTopNoted ? (
                      <>
                        <FiBookmark size={12} /> TOP NOTED
                      </>
                    ) : (
                      <>
                        <FiAlertTriangle size={12} /> TOP ISSUE
                      </>
                    )}
                  </span>
                  <div className="highlighted-badges">
                    <span className="h-badge code">{item.ticketCode}</span>
                    <span className="h-badge source">{item.appSource || source || "Go-Seek"}</span>
                    <span className={`h-badge status-${(item.status || "OPEN").toLowerCase()}`}>
                      {item.status || "OPEN"}
                    </span>
                  </div>
                </div>
                <h5 className="highlighted-card-title">{item.title}</h5>
                <p className="highlighted-card-desc">{item.description}</p>

                <div className="highlighted-resolution-row">
                  {item.resolvedVersion ? (
                    <span className="resolved-version-badge">
                      <FiTag size={12} /> Resolved in <strong>{item.resolvedVersion}</strong>
                    </span>
                  ) : isResolved ? (
                    <span className="resolved-version-badge">
                      <FiCheckCircle size={12} /> Resolved (Latest release)
                    </span>
                  ) : (
                    <span className="pending-version-badge">
                      Status: <strong>{item.status || "OPEN"}</strong> · Pending release fix
                    </span>
                  )}
                </div>

                <div className="highlighted-card-foot">
                  <span>Priority: <strong>{item.priority || "MEDIUM"}</strong></span>
                  {item.highlightedAt && (
                    <span className="d-inline-flex align-items-center gap-1">
                      <FiClock size={12} /> Pinned {new Date(item.highlightedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export const ProjectIssuesModal = ({ show, onHide, projectName = "Go-Seek", source = "Go-Seek" }) => {
  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title className="fs-5 d-flex align-items-center gap-2">
          <FiAlertTriangle className="text-warning" />
          <span>{projectName} — Top Issues &amp; Resolution Versions</span>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {show && (
          <HighlightedTickets
            source={source}
            title={`${projectName} Top Issues & Top Noted`}
            showEmptyState
          />
        )}
      </Modal.Body>
    </Modal>
  );
};

export default HighlightedTickets;
