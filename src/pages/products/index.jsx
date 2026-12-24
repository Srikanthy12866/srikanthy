import React, { useState, useMemo, useEffect } from "react";
import "./style.css";
import { Link } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col, Modal } from "react-bootstrap";
import { products, meta, socialprofils } from "../../content_option";
import { useTranslation } from "react-i18next";
import {
  FiExternalLink,
  FiGithub,
  FiSearch,
  FiCheckCircle,
  FiLayers,
  FiCpu,
  FiActivity,
  FiX,
  FiDownload,
  FiTerminal,
  FiInfo,
  FiArrowLeft,
  FiAlertTriangle,
  FiBookOpen,
  FiCopy,
  FiCheck,
  FiPackage,
  FiZap,
} from "react-icons/fi";
import { SiUbuntu, SiDebian, SiLinux } from "react-icons/si";
import { UbuntuDownloadCenter } from "../../components/UbuntuDownloadCenter/UbuntuDownloadCenter";
import { ProjectIssuesModal } from "../../components/HighlightedTickets/HighlightedTickets";
import { fetchLiveGoSeekData } from "../go-seek-manual/manualData";

// Detect Client Operating System with specific Ubuntu recognition
export const detectClientOS = () => {
  if (typeof window === "undefined" || !window.navigator) {
    return { name: "Unknown OS", isUbuntu: false, isLinuxFamily: false };
  }

  const userAgent = window.navigator.userAgent || "";
  const platform = window.navigator.platform || "";

  if (/Android/i.test(userAgent)) {
    return { name: "Android", isUbuntu: false, isLinuxFamily: false };
  }
  if (/iPad|iPhone|iPod/.test(userAgent) || (platform === "MacIntel" && window.navigator.maxTouchPoints > 1)) {
    return { name: "iOS", isUbuntu: false, isLinuxFamily: false };
  }
  if (/Macintosh|MacIntel|MacPPC|Mac68K/i.test(platform) || /Mac OS X/i.test(userAgent)) {
    return { name: "macOS", isUbuntu: false, isLinuxFamily: false };
  }
  if (/Win32|Win64|Windows|WinCE/i.test(platform) || /Windows NT|Win64|WOW64/i.test(userAgent)) {
    let winVer = "Windows";
    if (/Windows NT 10.0/i.test(userAgent)) winVer = "Windows 10/11";
    return { name: winVer, isUbuntu: false, isLinuxFamily: false };
  }
  if (/Linux|X11/i.test(platform) || /Linux|X11|Ubuntu|Debian|Fedora|CentOS|RedHat/i.test(userAgent)) {
    const isUbuntuExplicit = /Ubuntu/i.test(userAgent) || /Ubuntu/i.test(platform);
    return {
      name: isUbuntuExplicit ? "Ubuntu Linux" : "Linux (Ubuntu Compatible)",
      isUbuntu: true,
      isLinuxFamily: true,
    };
  }
  return { name: "Unknown OS", isUbuntu: false, isLinuxFamily: false };
};

// Generate comprehensive Ubuntu / Linux User Guide
const generateUserGuide = (product) => {
  const prodTitle = product?.title || "Go Seeker";
  const repoUrl = product?.github || "https://github.com/Srikanthy12866/Go-Seek";

  return `================================================================================
                    ${prodTitle.toUpperCase()} - USER GUIDE & QUICK START
            Deep Hardware Diagnostic Suite for Ubuntu / Linux
================================================================================

Repository: ${repoUrl}
Platform:   Ubuntu 20.04 / 22.04 / 24.04 LTS (and Debian/Linux family)
Runtime:    Node.js (>= 18.x), Electron, React

--------------------------------------------------------------------------------
1. SYSTEM REQUIREMENTS & PREREQUISITES
--------------------------------------------------------------------------------
- Operating System: Ubuntu, Debian, Fedora, Arch Linux (x86_64 or ARM64)
- Linux Kernel: 5.x or 6.x with readable /sys/devices and /proc interfaces
- Node.js & npm: Node.js 18 or newer recommended

Install dependencies on Ubuntu/Debian:
  $ sudo apt update
  $ sudo apt install -y curl git build-essential

--------------------------------------------------------------------------------
2. RUNNING THE APPLICATION
--------------------------------------------------------------------------------
Option A: Full Desktop Mode (Electron with real-time kernel telemetry):
  $ npm run desktop

Option B: Standalone Package Installation:
  $ sudo dpkg -i Go-Seek-0.1.0-amd64.deb

================================================================================
Generated for: Srikanth Yepalagunta - ${prodTitle} Project
================================================================================`;
};

// Utility to trigger client-side text file download
const triggerFileDownload = (content, filename, mimeType = "text/plain") => {
  const blob = new Blob([content], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const Products = () => {
  const { t } = useTranslation();
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeProduct, setActiveProduct] = useState(null);
  const [modalTab, setModalTab] = useState("overview"); // "overview" | "downloads" | "architecture"
  const [issuesModalProduct, setIssuesModalProduct] = useState(null);

  const resolveTicketSource = (product) => {
    if (!product) return "Go-Seek";
    if (product.ticketSource) return product.ticketSource;
    const title = (product.title || "").toLowerCase();
    if (title.includes("go seek") || title.includes("go-seek")) return "Go-Seek";
    return product.title || "Go-Seek";
  };

  const [detectedOS, setDetectedOS] = useState(() => detectClientOS());

  useEffect(() => {
    setDetectedOS(detectClientOS());
  }, []);

  const [liveNpmData, setLiveNpmData] = useState(null);
  const [pkgManager, setPkgManager] = useState("npm");
  const [copiedCmd, setCopiedCmd] = useState(false);

  const liveNpmVersion = liveNpmData?.meta?.version && liveNpmData.meta.version !== "latest"
    ? liveNpmData.meta.version
    : null;

  const isNpmPackageProduct = (product) =>
    product?.id === "npm-go-seek" || Boolean(product?.manualRoute);

  const getInstallCommand = (mgr = pkgManager) => {
    switch (mgr) {
      case "pnpm": return "pnpm add go-seek";
      case "yarn": return "yarn add go-seek";
      case "bun": return "bun add go-seek";
      default: return "npm i go-seek";
    }
  };

  const handleCopyInstall = async (cmd) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch (_) { }
  };

  const handleDownloadLiveManual = () => {
    const ver = liveNpmVersion || "latest";
    const filename = `Go-Seek-User-Manual-v${ver}.md`;
    if (liveNpmData?.rawManualMarkdown) {
      triggerFileDownload(liveNpmData.rawManualMarkdown, filename);
      return;
    }
    const link = document.createElement("a");
    link.href = `${import.meta.env.BASE_URL}Go-Seek-User-Manual.md`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  useEffect(() => {
    let mounted = true;
    fetchLiveGoSeekData().then((data) => {
      if (mounted && data) setLiveNpmData(data);
    }).catch(() => { });
    return () => { mounted = false; };
  }, []);

  const enrichedProducts = useMemo(() => {
    if (!liveNpmVersion) return products;
    return products.map((p) => {
      if (p.id !== "npm-go-seek") return p;
      return {
        ...p,
        badge: `npm • v${liveNpmVersion} • MIT`,
        stats: { ...(p.stats || {}), version: `v${liveNpmVersion} (MIT)` },
      };
    });
  }, [liveNpmVersion]);

  const categories = useMemo(() => {
    const cats = new Set(enrichedProducts.map((p) => p.category));
    return ["All", ...Array.from(cats)];
  }, [enrichedProducts]);

  const filteredProducts = useMemo(() => {
    return enrichedProducts.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        product.title.toLowerCase().includes(q) ||
        product.tagline.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        product.techStack.some((tech) => tech.toLowerCase().includes(q));

      return matchesCategory && matchesSearch;
    });
  }, [enrichedProducts, selectedCategory, searchQuery]);

  const handleOpenProduct = (product, initialTab = "overview") => {
    setActiveProduct(product);
    setModalTab(initialTab);
  };

  const handleDownload = (product = activeProduct) => {
    if (!product) return;
    setDetectedOS(detectClientOS());
    handleOpenProduct(product, "downloads");
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setActiveProduct(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <HelmetProvider>
      <Container className="About-header products_section pb-5">
        <Helmet>
          <meta charSet="utf-8" />
          <title>{`Products | ${meta.title}`}</title>
          <meta name="description" content={meta.description} />
        </Helmet>

        {/* Back Link */}
        <div className="mb-3 pt-4">
          <Link to="/" className="back-to-home-link d-inline-flex align-items-center text-decoration-none">
            <FiArrowLeft className="me-2" />
            <span>Back to Portfolio Overview</span>
          </Link>
        </div>

        {/* Section Header */}
        <Row className="mb-4 mt-2">
          <Col lg="10">
            <h1 className="display-4 mb-2 products-main-title">
              {t("products_title")}
            </h1>
            <p className="products-subtitle text-muted">
              Explore engineered applications, real-time Linux diagnostic suites, and distributed software systems.
            </p>
            <hr className="t_border my-4 ml-0 text-left" />
          </Col>
        </Row>

        {/* Search & Filter Toolbar */}
        <div className="products-toolbar mb-4">
          <div className="products-search-wrapper mb-3 mb-md-0">
            <FiSearch className="search-icon" />
            <input
              type="text"
              id="product-search-input"
              className="products-search-input"
              placeholder={t("search_products")}
              aria-label={t("search_products")}
              maxLength={120}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="clear-search-btn"
                onClick={() => setSearchQuery("")}
                title="Clear search"
                aria-label="Clear search"
              >
                <FiX />
              </button>
            )}
          </div>

          <div className="products-filter-pills">
            {categories.map((category) => {
              const count =
                category === "All"
                  ? products.length
                  : products.filter((p) => p.category === category).length;

              return (
                <button
                  key={category}
                  type="button"
                  className={`filter-pill ${selectedCategory === category ? "active" : ""
                    }`}
                  onClick={() => setSelectedCategory(category)}
                >
                  <span>
                    {category === "All" ? t("all_categories") : category}
                  </span>
                  <span className="pill-count">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Products Grid */}
        {filteredProducts.length === 0 ? (
          <div className="no-products-box text-center py-5">
            <FiCpu className="empty-icon mb-3" />
            <h3 className="h4">{t("no_products_found")}</h3>
            <p className="text-muted">
              Try adjusting your search terms or filter selection.
            </p>
            <button
              type="button"
              className="btn btn-outline-secondary mt-3 px-4 py-2"
              onClick={() => {
                setSelectedCategory("All");
                setSearchQuery("");
              }}
            >
              {t("reset_filters")}
            </button>
          </div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map((product) => {
              const isSingle = filteredProducts.length === 1;
              return (
                <div
                  key={product.id}
                  className={`product-card ${isSingle ? "featured-single" : ""}`}
                  onClick={() => handleOpenProduct(product, "overview")}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenProduct(product, "overview");
                    }
                  }}
                >
                  <div className="product-media">
                    <img
                      src={product.img}
                      alt={product.title}
                      loading="lazy"
                      className="product-image"
                    />
                    <div className="media-overlay"></div>
                    <div className="product-badge-group">
                      <span className="product-category-tag">
                        {product.category}
                      </span>
                      <span className="product-status-indicator">
                        <span className="pulse-dot"></span>
                        {product.status}
                      </span>
                    </div>
                  </div>

                  <div className="product-body">
                    <div className="product-header">
                      <h3 className="product-title">{product.title}</h3>
                      <p className="product-tagline">{product.tagline}</p>
                    </div>

                    <p className="product-description-snippet">
                      {product.description}
                    </p>

                    <div className="product-features-snippet">
                      {product.features
                        .slice(0, isSingle ? 4 : 2)
                        .map((feat, idx) => (
                          <div key={idx} className="feature-snippet-item">
                            <FiCheckCircle className="check-icon me-2" />
                            <span>{feat}</span>
                          </div>
                        ))}
                    </div>

                    <div className="product-tech-chips">
                      {(isSingle
                        ? product.techStack
                        : product.techStack.slice(0, 4)
                      ).map((tech, idx) => (
                        <span key={idx} className="tech-badge">
                          {tech}
                        </span>
                      ))}
                      {!isSingle && product.techStack.length > 4 && (
                        <span className="tech-badge-more">
                          +{product.techStack.length - 4}
                        </span>
                      )}
                    </div>

                    <div
                      className="product-actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        className="product-btn-primary"
                        onClick={() => handleOpenProduct(product, "overview")}
                      >
                        <FiLayers className="me-2" />
                        {t("quick_view")}
                      </button>

                      {isNpmPackageProduct(product) ? (
                        <>
                          <Link
                            to={product.manualRoute}
                            className="product-btn-manual"
                            title="Open User Manual & Search Parameters"
                          >
                            <FiBookOpen className="me-1" />
                            Manual &amp; Params
                          </Link>
                          <button
                            type="button"
                            className="product-btn-npm"
                            onClick={() => handleOpenProduct(product, "downloads")}
                            title="Install go-seek via npm"
                          >
                            <FiTerminal className="me-1" />
                            npm i go-seek
                          </button>
                        </>
                      ) : (
                        <button
                          className="product-btn-download"
                          onClick={() => handleDownload(product)}
                          title="Download Go Seeker for Ubuntu / Linux"
                        >
                          <SiUbuntu className="me-1 ubuntu-card-icon" />
                          Linux Download
                        </button>
                      )}

                      <a
                        href={product.github || socialprofils.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="product-btn-icon"
                        title={t("view_code")}
                        aria-label={`${product.title} GitHub repository`}
                      >
                        <FiGithub />
                      </a>

                      <button
                        type="button"
                        className="product-btn-issues"
                        onClick={() => setIssuesModalProduct(product)}
                        title={`View ${product.title} Top Issues & Resolved Versions`}
                      >
                        <FiAlertTriangle className="me-1" />
                        Issues
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Responsive Product Quick View Modal */}
        {activeProduct && (
          <Modal
            show={!!activeProduct}
            onHide={() => setActiveProduct(null)}
            size="lg"
            centered
            className="product-detail-modal"
          >
            <div className="modal-content-glass">
              {/* Header */}
              <div className="modal-header-custom">
                <div className="modal-title-group">
                  <span className="modal-category-badge">
                    {activeProduct.category}
                  </span>
                  <h2 className="modal-product-title mt-1">
                    {activeProduct.title}
                  </h2>
                  <p className="modal-product-tagline text-muted mb-0">
                    {activeProduct.tagline}
                  </p>
                </div>
                <button
                  className="modal-close-btn"
                  onClick={() => setActiveProduct(null)}
                  aria-label="Close"
                >
                  <FiX />
                </button>
              </div>

              {/* Modal Navigation Tabs (Responsive & Product-Aware) */}
              <div className="modal-nav-tabs">
                <button
                  type="button"
                  className={`modal-tab-btn ${modalTab === "overview" ? "active" : ""}`}
                  onClick={() => setModalTab("overview")}
                >
                  <FiInfo className="me-1" />
                  <span>Overview &amp; Features</span>
                </button>
                <button
                  type="button"
                  className={`modal-tab-btn ${modalTab === "downloads" ? "active" : ""}`}
                  onClick={() => setModalTab("downloads")}
                >
                  {isNpmPackageProduct(activeProduct) ? (
                    <>
                      <FiPackage className="me-1" />
                      <span>Install via npm</span>
                    </>
                  ) : (
                    <>
                      <FiDownload className="me-1" />
                      <span>Linux Downloads</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className={`modal-tab-btn ${modalTab === "architecture" ? "active" : ""}`}
                  onClick={() => setModalTab("architecture")}
                >
                  <FiCpu className="me-1" />
                  <span>{isNpmPackageProduct(activeProduct) ? "Package Architecture" : "Kernel Architecture"}</span>
                </button>
              </div>

              <div className="modal-body-custom">
                {/* Visual Banner */}
                <div className="modal-banner-img-wrap mb-4">
                  <img
                    src={activeProduct.img}
                    alt={activeProduct.title}
                    className="modal-banner-img"
                  />
                  <div className="modal-banner-overlay">
                    {activeProduct.stats && (
                      <div className="modal-stats-bar">
                        {Object.entries(activeProduct.stats).map(
                          ([key, value]) => (
                            <div key={key} className="stat-item">
                              <span className="stat-label">
                                {key.toUpperCase()}
                              </span>
                              <span className="stat-value">{value}</span>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* TAB 1: Overview & Features */}
                {modalTab === "overview" && (
                  <div className="tab-pane-fade">
                    {/* Structured Product Description */}
                    <div className="modal-section mb-4">
                      <h4 className="modal-section-title">
                        <FiActivity className="me-2 text-primary" />
                        Product Description
                      </h4>
                      <div className="product-full-desc-card p-3 rounded-3 mb-3">
                        <p className="modal-desc-text mb-2">
                          {activeProduct.description}
                        </p>
                        <p className="modal-desc-sub text-muted small mb-0">
                          {isNpmPackageProduct(activeProduct)
                            ? "Cross-platform npm library for Node.js (>=20), Electron, and browsers with zero runtime dependencies and no OS download restrictions."
                            : "Built specifically for Linux distributions (Ubuntu / Debian) with strict zero-guesswork kernel sysfs telemetry."}
                        </p>
                      </div>
                    </div>

                    {/* Key Capabilities */}
                    <div className="modal-section mb-4">
                      <h4 className="modal-section-title">
                        <FiCheckCircle className="me-2 text-success" />
                        {t("key_capabilities")}
                      </h4>
                      <div className="modal-features-list">
                        {activeProduct.features.map((feat, idx) => (
                          <div key={idx} className="modal-feature-row">
                            <FiCheckCircle className="feature-check-icon text-success" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Tech Stack Chips */}
                    <div className="modal-section mb-4">
                      <h4 className="modal-section-title">
                        <FiLayers className="me-2 text-info" />
                        {t("tech_stack")}
                      </h4>
                      <div className="modal-tech-tags">
                        {activeProduct.techStack.map((tech, idx) => (
                          <span key={idx} className="modal-tech-pill">
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: npm Install Hub (for go-seek package) OR Linux Download Center (for Go Seeker desktop app) */}
                {modalTab === "downloads" && (
                  <div className="tab-pane-fade" id="ubuntu-download-center">
                    {isNpmPackageProduct(activeProduct) ? (
                      <div className="npm-install-hub">
                        <div className="npm-hub-header">
                          <div className="npm-hub-icon">
                            <FiPackage />
                          </div>
                          <div>
                            <div className="d-flex align-items-center flex-wrap gap-2">
                              <h4 className="mb-0 npm-hub-title">Install go-seek from npm</h4>
                              <span className="npm-hub-version-pill">
                                v{liveNpmVersion || "latest"} · MIT · 0 Runtime Deps
                              </span>
                            </div>
                            <p className="text-muted small mb-0 mt-1">
                              Works directly on Windows, Linux, macOS, Electron, and browsers — no OS installer or download restriction required.
                            </p>
                          </div>
                        </div>

                        {/* Package Manager Switcher */}
                        <div className="npm-pm-tabs" role="tablist" aria-label="Package manager">
                          {["npm", "pnpm", "yarn", "bun"].map((mgr) => (
                            <button
                              key={mgr}
                              type="button"
                              role="tab"
                              aria-selected={pkgManager === mgr}
                              className={`npm-pm-tab ${pkgManager === mgr ? "active" : ""}`}
                              onClick={() => setPkgManager(mgr)}
                            >
                              {mgr}
                            </button>
                          ))}
                        </div>

                        {/* Copyable Command Box */}
                        <div className="npm-command-box">
                          <code>
                            <span className="npm-prompt">$</span> {getInstallCommand(pkgManager)}
                          </code>
                          <button
                            type="button"
                            className="npm-copy-btn"
                            onClick={() => handleCopyInstall(getInstallCommand(pkgManager))}
                          >
                            {copiedCmd ? (
                              <><FiCheck className="me-1" /> Copied</>
                            ) : (
                              <><FiCopy className="me-1" /> Copy</>
                            )}
                          </button>
                        </div>

                        {/* Quick Code Usage */}
                        <pre className="npm-quick-code"><code>{`import { createGoSeek } from "go-seek";
                          const goSeek = createGoSeek();
                          const snapshot = await goSeek.getSnapshot({ sections: ["system", "cpu", "memory", "network"] });
                          console.log(snapshot.cpu);
                          goSeek.dispose();`}</code></pre>

                        {/* What's New Banner if live changelog loaded */}
                        {liveNpmData?.latestRelease && (
                          <div className="npm-whats-new-box">
                            <div className="npm-whats-new-badge">
                              <FiZap className="me-1" /> What&apos;s New in v{liveNpmData.latestRelease.version}
                            </div>
                            <p className="small mb-0 mt-1">{liveNpmData.latestRelease.summary}</p>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="npm-hub-actions">
                          <Link
                            to={activeProduct.manualRoute}
                            className="npm-hub-btn-primary"
                            onClick={() => setActiveProduct(null)}
                          >
                            <FiBookOpen className="me-2" />
                            Open User Manual &amp; Parameter Finder
                          </Link>
                          <button
                            type="button"
                            className="npm-hub-btn-secondary"
                            onClick={handleDownloadLiveManual}
                          >
                            <FiDownload className="me-2" />
                            Download Manual (.md)
                          </button>
                          <a
                            href="https://www.npmjs.com/package/go-seek"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="npm-hub-btn-secondary"
                          >
                            <FiExternalLink className="me-2" />
                            View on npmjs.com
                          </a>
                        </div>
                      </div>
                    ) : (
                      <UbuntuDownloadCenter
                        product={activeProduct}
                        clientOS={detectedOS}
                        isUbuntuDetected={detectedOS?.isUbuntu || detectedOS?.isLinuxFamily}
                        onGuideDownload={() =>
                          triggerFileDownload(
                            generateUserGuide(activeProduct),
                            `${activeProduct.title.replace(/\s+/g, "_")}_Ubuntu_User_Guide.txt`
                          )
                        }
                      />
                    )}
                  </div>
                )}

                {/* TAB 3: Architecture (Package Architecture for go-seek npm, Kernel Architecture for Go Seeker Linux app) */}
                {modalTab === "architecture" && (
                  <div className="tab-pane-fade">
                    <div className="modal-section mb-4">
                      <h4 className="modal-section-title">
                        <FiCpu className="me-2 text-warning" />
                        {isNpmPackageProduct(activeProduct) ? "Package Architecture & Exports" : t("architecture_overview")}
                      </h4>
                      <div className="architecture-box p-3 rounded-3 mb-3">
                        <p className="mb-2">{activeProduct.architecture}</p>
                      </div>

                      {isNpmPackageProduct(activeProduct) ? (
                        <div className="arch-breakdown-cards">
                          <div className="arch-card p-3 mb-2 rounded-2">
                            <strong className="d-block text-success small">1. Zero-Dependency Native Collectors</strong>
                            <span className="small text-muted">
                              Reads host OS, CPU, memory, disk, GPU, USB, PCI, and network details using pure Node.js built-ins and native OS interfaces across Windows, Linux, and macOS.
                            </span>
                          </div>
                          <div className="arch-card p-3 mb-2 rounded-2">
                            <strong className="d-block text-success small">2. Dual-Target Conditional Exports</strong>
                            <span className="small text-muted">
                              Ships separate ESM entrypoints for Node.js/Electron (`go-seek`) and browsers (`go-seek/browser`) with bundled `.d.ts` TypeScript declarations.
                            </span>
                          </div>
                          <div className="arch-card p-3 mb-2 rounded-2">
                            <strong className="d-block text-success small">3. Availability Envelopes &amp; EventEmitter Monitor</strong>
                            <span className="small text-muted">
                              Every section returns `{`{ available, data?, error? }`}` so restricted environments degrade cleanly, paired with `startMonitoring()` and explicit `dispose()`.
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="arch-breakdown-cards">
                          <div className="arch-card p-3 mb-2 rounded-2">
                            <strong className="d-block text-primary small">1. Sandboxed IPC Layer</strong>
                            <span className="small text-muted">
                              Strict contextIsolation: true and nodeIntegration: false keeps Chromium renderer decoupled from host root privileges.
                            </span>
                          </div>
                          <div className="arch-card p-3 mb-2 rounded-2">
                            <strong className="d-block text-primary small">2. Kernel sysfs Telemetry</strong>
                            <span className="small text-muted">
                              Direct queries against /sys/devices/system/cpu and /sys/class/thermal sample true hardware clock frequencies continuously.
                            </span>
                          </div>
                          <div className="arch-card p-3 mb-2 rounded-2">
                            <strong className="d-block text-primary small">3. Reactive Polling Engine</strong>
                            <span className="small text-muted">
                              Isolated Electron UtilityProcesses stream delta updates to React gauges without blocking the UI thread.
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="modal-footer-custom">
                <div className="d-flex align-items-center gap-2 flex-wrap w-100 justify-content-between">
                  <div className="d-flex gap-2 flex-wrap">
                    <button
                      className="modal-action-btn primary"
                      onClick={() => setModalTab("downloads")}
                    >
                      <SiUbuntu className="me-1" />
                      Ubuntu Downloads (.deb)
                    </button>
                    <a
                      href={activeProduct.github || socialprofils.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="modal-action-btn secondary"
                    >
                      <FiGithub className="me-1" />
                      {t("view_code")}
                    </a>
                    <button
                      type="button"
                      className="modal-action-btn secondary"
                      style={{ color: "#f59e0b", borderColor: "rgba(245, 158, 11, 0.5)" }}
                      onClick={() => setIssuesModalProduct(activeProduct)}
                    >
                      <FiAlertTriangle className="me-1" />
                      Issues
                    </button>
                  </div>

                  {activeProduct.link && activeProduct.link !== "#" && (
                    <a
                      href={activeProduct.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="modal-action-btn secondary"
                    >
                      <FiExternalLink className="me-1" />
                      Repository
                    </a>
                  )}
                </div>
              </div>
            </div>
          </Modal>
        )}

        {/* Project Top Issues & Resolved Version Modal */}
        <ProjectIssuesModal
          show={!!issuesModalProduct}
          onHide={() => setIssuesModalProduct(null)}
          projectName={issuesModalProduct?.title || "Go-Seek"}
          source={resolveTicketSource(issuesModalProduct)}
        />
      </Container>
    </HelmetProvider>
  );
};

export const Portfolio = Products;
export default Products;
