import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Badge, Button, Form, Spinner } from "react-bootstrap";
import {
  FiDownload,
  FiSearch,
  FiCopy,
  FiCheck,
  FiArrowLeft,
  FiPrinter,
  FiPackage,
  FiRefreshCw,
  FiZap,
  FiClock,
  FiCode,
  FiChevronDown,
  FiChevronUp,
  FiFilter,
} from "react-icons/fi";
import { fetchLiveGoSeekData, GO_SEEK_SOURCES } from "./manualData";
import "./style.css";

/**
 * Dynamic Table-Driven User Manual & Parameter Explorer for the `go-seek` npm package.
 * Live-scrapes the latest npm version, parses all methods/parameters from the package
 * README/USER_MANUAL, provides per-category filters, and renders a runnable example
 * for every single method.
 */
export function GoSeekManualPage() {
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [expandedRows, setExpandedRows] = useState({});
  const [expandAll, setExpandAll] = useState(false);
  const [copiedId, setCopiedId] = useState("");

  const loadLatest = async (bypassCache = false) => {
    if (bypassCache) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchLiveGoSeekData({ bypassCache });
      setLiveData(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLatest(false);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    const list = liveData?.parameters || [];
    counts.set("All", list.length);
    list.forEach((item) => {
      const cat = item.category || "General";
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    return Array.from(counts.entries());
  }, [liveData]);

  const filteredParams = useMemo(() => {
    const list = liveData?.parameters || [];
    const q = query.trim().toLowerCase();
    return list.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!q) return true;
      const haystack = `${item.name} ${item.category} ${item.description} ${item.browserCompatible || ""} ${item.osSupport || ""} ${item.example || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [liveData, query, category]);

  const toggleRow = (key) => {
    setExpandedRows((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleExpandAll = () => {
    const next = !expandAll;
    setExpandAll(next);
    const map = {};
    if (next) {
      filteredParams.forEach((p) => {
        map[`${p.category}-${p.name}`] = true;
      });
    }
    setExpandedRows(map);
  };

  const handleCopy = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(""), 1800);
    } catch (_) {}
  };

  const handleDownloadManual = () => {
    const version = liveData?.meta?.version || "latest";
    const filename = `Go-Seek-User-Manual-v${version}.md`;
    const content = liveData?.rawManualMarkdown;
    if (content) {
      const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return;
    }
    const link = document.createElement("a");
    link.href = `${import.meta.env.BASE_URL}Go-Seek-User-Manual.md`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const meta = liveData?.meta;
  const latestRelease = liveData?.latestRelease;
  const publishedDate = meta?.publishedAt
    ? new Date(meta.publishedAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
    : null;

  return (
    <HelmetProvider>
      <Container className="manual-page-container py-5">
        <Helmet>
          <title>
            {meta ? `go-seek v${meta.version} API & User Manual` : "go-seek API & User Manual"} | Srikanth Yepalagunta
          </title>
          <meta
            name="description"
            content="Interactive table-driven user manual, per-category filters, runnable method examples, and live npm release highlights for go-seek."
          />
        </Helmet>

        {/* Top Bar */}
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
          <Link to="/products" className="manual-back-link">
            <FiArrowLeft className="me-2" /> Back to Products
          </Link>
          <div className="d-flex gap-2 flex-wrap">
            <Button
              variant="outline-secondary"
              size="sm"
              className="manual-action-btn"
              onClick={() => loadLatest(true)}
              disabled={refreshing || loading}
            >
              <FiRefreshCw className={`me-1 ${refreshing ? "spin-icon" : ""}`} />
              {refreshing ? "Syncing…" : "Sync Latest"}
            </Button>
            <Button variant="success" size="sm" className="manual-action-btn" onClick={handleDownloadManual}>
              <FiDownload className="me-1" /> Download Manual (.md)
            </Button>
            <Button variant="outline-light" size="sm" className="manual-action-btn" onClick={() => window.print()}>
              <FiPrinter className="me-1" /> Print / PDF
            </Button>
          </div>
        </div>

        {loading && !liveData ? (
          <div className="manual-section-card text-center py-5">
            <Spinner animation="border" variant="success" className="mb-3" />
            <p className="mb-0 text-muted">Syncing latest go-seek package metadata, API table, and changelog…</p>
          </div>
        ) : (
          <>
            {/* Compact Hero Header */}
            <section className="manual-hero-card mb-4">
              <div className="manual-hero-top">
                <div>
                  <div className="manual-eyebrow">
                    <FiPackage className="me-1" /> NPM PACKAGE · v{meta?.version || "latest"}
                    {meta?.codename ? ` (${meta.codename})` : ""}
                    {publishedDate ? ` · Published ${publishedDate}` : ""}
                  </div>
                  <h1 className="manual-title">go-seek API Reference &amp; User Manual</h1>
                  <p className="manual-subtitle">{meta?.description}</p>
                </div>
                <div className="manual-install-compact">
                  <code>npm i go-seek</code>
                  <button
                    type="button"
                    className="manual-copy-btn"
                    onClick={() => handleCopy("install", "npm i go-seek")}
                    aria-label="Copy npm i go-seek"
                  >
                    {copiedId === "install" ? <><FiCheck className="me-1" /> Copied</> : <><FiCopy className="me-1" /> Copy</>}
                  </button>
                </div>
              </div>

              <div className="manual-badges-row">
                <Badge bg="success" className="manual-meta-badge">Latest: v{meta?.version}</Badge>
                <Badge bg="dark" className="manual-meta-badge">Runtime Deps: {meta?.runtimeDependencies ?? 0}</Badge>
                <Badge bg="dark" className="manual-meta-badge">Node {meta?.nodeRequirement || ">=20"}</Badge>
                <Badge bg="dark" className="manual-meta-badge">License: {meta?.license || "MIT"}</Badge>
                <span className="manual-source-note">
                  <FiClock className="me-1" /> {meta?.sourceLabel}
                </span>
                <a href={GO_SEEK_SOURCES.npmPageUrl} target="_blank" rel="noopener noreferrer" className="manual-ext-link">
                  npm ↗
                </a>
                <a href={GO_SEEK_SOURCES.repoUrl} target="_blank" rel="noopener noreferrer" className="manual-ext-link">
                  GitHub ↗
                </a>
              </div>
            </section>

            {/* What's New Get-Go Card */}
            {latestRelease && (
              <section className="manual-whats-new-card mb-4">
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                  <span className="manual-new-pill"><FiZap className="me-1" /> WHAT&apos;S NEW IN v{latestRelease.version}</span>
                  {meta?.allVersions?.length > 1 && (
                    <span className="small text-muted">
                      Versions: {meta.allVersions.slice(0, 5).map((v) => `v${v}`).join(" · ")}
                    </span>
                  )}
                </div>
                <p className="mb-2 manual-whats-new-summary">{latestRelease.summary}</p>
                {latestRelease.highlights?.length > 0 && (
                  <ul className="manual-whats-new-list mb-0">
                    {latestRelease.highlights.slice(0, 6).map((item, idx) => (
                      <li key={idx}><code>{item}</code></li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {/* Main Table-Driven API Reference with Per-Category Filters & Examples */}
            <section className="manual-section-card">
              <div className="manual-table-toolbar">
                <div className="manual-search-box">
                  <FiSearch className="manual-search-icon" />
                  <Form.Control
                    type="search"
                    className="manual-search-input ps-5"
                    placeholder="Filter methods, parameters, categories, or code examples…"
                    aria-label="Search go-seek methods and parameters"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <Form.Select
                    size="sm"
                    className="manual-cat-select"
                    aria-label="Filter by category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categoryCounts.map(([cat, count]) => (
                      <option key={cat} value={cat}>
                        {cat} ({count})
                      </option>
                    ))}
                  </Form.Select>
                  <button
                    type="button"
                    className={`manual-pill-btn ${expandAll ? "active" : ""}`}
                    onClick={handleToggleExpandAll}
                  >
                    <FiCode className="me-1" />
                    {expandAll ? "Hide All Examples" : "Show All Examples"}
                  </button>
                  <Badge bg="success" pill>{filteredParams.length} / {liveData?.parameters?.length || 0}</Badge>
                </div>
              </div>

              {/* Category Filter Pills for EVERY section */}
              <div className="manual-category-strip" role="group" aria-label="Filter by section category">
                <span className="manual-filter-label"><FiFilter className="me-1" /> Sections:</span>
                {categoryCounts.map(([cat, count]) => (
                  <button
                    key={cat}
                    type="button"
                    className={`manual-pill-btn ${category === cat ? "active" : ""}`}
                    onClick={() => setCategory(cat)}
                  >
                    {cat} <span className="manual-pill-count">{count}</span>
                  </button>
                ))}
              </div>

              {/* Compact Runtime Legend */}
              <div className="manual-runtime-legend">
                <span><strong>Browser (FE):</strong> Accessible from frontend frameworks (React, Vue, Angular) running in a browser via <code>go-seek/browser</code>.</span>
                <span><strong>OS Support (Backend):</strong> Node.js / Electron access to native OS &amp; firmware interfaces.</span>
              </div>

              {/* Structured Table with Expandable Per-Method Runnable Examples */}
              <div className="table-responsive manual-table-wrap">
                <table className="manual-param-table">
                  <thead>
                    <tr>
                      <th style={{ width: "18%" }}>Method / Parameter</th>
                      <th style={{ width: "16%" }}>Section</th>
                      <th style={{ width: "30%" }}>How It Works</th>
                      <th style={{ width: "13%" }} title="Can be called from browser frontend frameworks (React, Vue, Angular)">Browser (FE)</th>
                      <th style={{ width: "14%" }} title="Backend Node.js access to OS and firmware interfaces">OS Support (Node.js)</th>
                      <th style={{ width: "9%", textAlign: "right" }}>Example</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredParams.map((item) => {
                      const rowKey = `${item.category}-${item.name}`;
                      const isOpen = Boolean(expandAll || expandedRows[rowKey]);
                      return (
                        <React.Fragment key={rowKey}>
                          <tr
                            className={`manual-data-row ${isOpen ? "expanded" : ""}`}
                            onClick={() => toggleRow(rowKey)}
                          >
                            <td className="manual-mono manual-method-cell">
                              <div>{item.name}</div>
                              {item.parameters && item.parameters !== "None" && (
                                <div className="manual-param-sub">Params: {item.parameters}</div>
                              )}
                            </td>
                            <td><span className="manual-cat-tag">{item.category}</span></td>
                            <td className="manual-desc-cell">
                              <div>{item.description || "Returns structured telemetry data."}</div>
                              {item.returns && (
                                <div className="manual-return-sub">Returns: <code>{item.returns}</code></div>
                              )}
                            </td>
                            <td>
                              <span
                                className={`manual-compat-pill compat-${item.browserLevel || "no"}`}
                                title={item.browserCompatible || "No (Node / Electron only)"}
                              >
                                {item.browserShort || item.browserCompatible || "✕ No"}
                              </span>
                            </td>
                            <td className="manual-os-cell">{item.osSupport || "Win · Linux · macOS"}</td>
                            <td style={{ textAlign: "right" }}>
                              <button
                                type="button"
                                className="manual-example-toggle"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleRow(rowKey);
                                }}
                              >
                                <FiCode className="me-1" />
                                {isOpen ? "Hide" : "Example"}
                                {isOpen ? <FiChevronUp className="ms-1" /> : <FiChevronDown className="ms-1" />}
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr className="manual-example-row">
                              <td colSpan={6}>
                                <div className="manual-example-drawer">
                                  <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="manual-example-label">
                                      Usage Example — <code>{item.name}</code>
                                    </span>
                                    <button
                                      type="button"
                                      className="manual-copy-btn"
                                      onClick={() => handleCopy(rowKey, item.example)}
                                    >
                                      {copiedId === rowKey ? <><FiCheck className="me-1" /> Copied</> : <><FiCopy className="me-1" /> Copy Example</>}
                                    </button>
                                  </div>
                                  <pre className="manual-code-block"><code>{item.example}</code></pre>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                    {filteredParams.length === 0 && (
                      <tr>
                        <td colSpan={6} className="text-center py-4 text-muted">
                          No methods match &ldquo;{query}&rdquo; in <strong>{category}</strong>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </Container>
    </HelmetProvider>
  );
}

export default GoSeekManualPage;
