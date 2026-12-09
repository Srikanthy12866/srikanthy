import React, { useState, useEffect, useCallback } from "react";
import { FiAlertTriangle, FiBookmark, FiRefreshCw, FiClock } from "react-icons/fi";
import { contactConfig } from "../../content_option";
import "./style.css";

export const HighlightedTickets = ({ source = "", compact = false, refreshTrigger = 0 }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHighlighted = useCallback(async () => {
    setLoading(true);
    try {
      const url = source
        ? `${contactConfig.highlightedTicketsEndpoint}?source=${encodeURIComponent(source)}`
        : contactConfig.highlightedTicketsEndpoint;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) {
        setItems([]);
        return;
      }
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [source]);

  useEffect(() => {
    loadHighlighted();
  }, [loadHighlighted, refreshTrigger]);

  if (loading && compact) return null;
  if (!loading && items.length === 0) return null;

  return (
    <section className={`highlighted-tickets-panel ${compact ? "compact" : ""}`} aria-label="Top Issues and Top Noted">
      <div className="highlighted-header">
        <div className="highlighted-title-wrap">
          <span className="highlighted-live-pill">
            <FiAlertTriangle size={13} /> PINNED BY ADMIN
          </span>
          <h4 className="highlighted-heading">Top Issues &amp; Top Noted</h4>
          <p className="highlighted-sub">
            Key issues and notable tickets highlighted by administrators for all users.
          </p>
        </div>
        <button
          type="button"
          className="highlighted-refresh-btn"
          onClick={loadHighlighted}
          disabled={loading}
          title="Refresh highlighted tickets"
        >
          <FiRefreshCw className={loading ? "spin-icon" : ""} size={14} /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="highlighted-loading">Loading highlighted notices…</div>
      ) : (
        <div className="highlighted-grid">
          {items.map((item) => {
            const isTopNoted = item.highlightLabel === "TOP_NOTED";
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
                    <span className="h-badge source">{item.appSource || "Go-Seek"}</span>
                    <span className={`h-badge status-${(item.status || "OPEN").toLowerCase()}`}>
                      {item.status || "OPEN"}
                    </span>
                  </div>
                </div>
                <h5 className="highlighted-card-title">{item.title}</h5>
                <p className="highlighted-card-desc">{item.description}</p>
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

export default HighlightedTickets;
