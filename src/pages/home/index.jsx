import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./style.css";
import { Helmet, HelmetProvider } from "react-helmet-async";
import Typewriter from "typewriter-effect";
import {
  introdata,
  meta,
  dataabout,
  worktimeline,
  skillGroups,
  services,
} from "../../content_option";
import blackAndWhiteImage from "../../assets/images/black-and-white-image.png";
import {
  FiCpu,
  FiLayers,
  FiTerminal,
  FiDownload,
  FiBriefcase,
  FiCheckCircle,
  FiCalendar,
  FiMapPin,
  FiCode,
  FiDatabase,
  FiServer,
  FiBox,
  FiArrowUpRight,
} from "react-icons/fi";
import { triggerResumeDownload } from "../../utils/getResume";
import { SideNav } from "../../components/SideNav/SideNav";
import { RightActionDock } from "../../components/RightActionDock/RightActionDock";
import { TicketTracker } from "../../components/TicketTracker/TicketTracker";
import { Container, Row, Col, Spinner } from "react-bootstrap";

export const Home = () => {
  const [downloadingResume, setDownloadingResume] = useState(false);

  const handleResumeDownload = async () => {
    if (downloadingResume) return;
    setDownloadingResume(true);
    try {
      await triggerResumeDownload("Srikanth_Yepalagunta_Resume.pdf");
    } finally {
      setDownloadingResume(false);
    }
  };

  return (
    <HelmetProvider>
      {/* 1. Left Side-Center Floating Navigation Rail */}
      <SideNav />

      {/* 2. Right Side Floating Action Hub */}
      <RightActionDock />

      <div className="portfolio-master-canvas">
        <Helmet>
          <meta charSet="utf-8" />
          <title>{meta.title}</title>
          <meta name="description" content={meta.description} />
        </Helmet>

        {/* ========================================================
            SECTION 1: HERO & DETAILS (#hero)
        ======================================================== */}
        <section id="hero" className="hero-section">
          <Container>
            <Row className="align-items-center hero-row py-4 py-lg-5">
              <Col lg="6" className="order-2 order-lg-1 hero-content-col">
                <div className="hero-role-line mb-3">
                  <span className="hero-role-rule" aria-hidden="true" />
                  <span>Distributed Systems &amp; Spring Boot Architect</span>
                </div>

                <h1 className="hero-name">{introdata.title}</h1>

                <div className="typewriter-hero mb-3">
                  <Typewriter
                    options={{
                      strings: [
                        introdata.animated.first,
                        introdata.animated.second,
                        introdata.animated.third,
                        introdata.animated.fourth,
                        introdata.animated.fifth,
                      ],
                      autoStart: true,
                      loop: true,
                      deleteSpeed: 10,
                    }}
                  />
                </div>

                <p className="hero-description mb-4">{introdata.description}</p>

                {/* Primary & Secondary CTA Actions */}
                <div className="hero-cta-group d-flex flex-wrap gap-3 mb-4">
                  <button
                    type="button"
                    className="btn btn-primary custom-btn custom-btn--primary px-4"
                    disabled={downloadingResume}
                    onClick={handleResumeDownload}
                  >
                    {downloadingResume ? (
                      <Spinner animation="border" size="sm" className="me-2" />
                    ) : (
                      <FiDownload className="me-2" aria-hidden="true" />
                    )}
                    <span>{downloadingResume ? "Downloading Resume…" : "Download Resume"}</span>
                  </button>
                  <Link to="/products" className="btn custom-btn custom-btn--secondary px-4">
                    <span>Explore Products</span>
                    <FiArrowUpRight className="ms-2" aria-hidden="true" />
                  </Link>
                </div>

                {/* Compact Engineering Spec Strip */}
                {Array.isArray(introdata.highlights) && introdata.highlights.length > 0 && (
                  <dl className="hero-spec-grid mb-0">
                    {introdata.highlights.map((item) => (
                      <div key={item.label} className="hero-spec-item">
                        <dt className="hero-spec-label">{item.label}</dt>
                        <dd className="hero-spec-val mb-0">{item.val}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </Col>

              {/* Srikanth's Image with Folded Paper Frame */}
              <Col lg="6" className="order-1 order-lg-2 text-center hero-image-col mb-4 mb-lg-0">
                <div className="hero-photo-frame">
                  <div
                    className="hero-avatar"
                    role="img"
                    aria-label="Portrait of Yepalagunta Srikanth"
                    style={{ backgroundImage: `url(${blackAndWhiteImage})` }}
                  >
                    <div className="reticle top-left" aria-hidden="true"></div>
                    <div className="reticle top-right" aria-hidden="true"></div>
                    <div className="reticle bottom-left" aria-hidden="true"></div>
                    <div className="reticle bottom-right" aria-hidden="true"></div>
                  </div>
                </div>
              </Col>
            </Row>
          </Container>
        </section>

        {/* ========================================================
            SECTION 2: ABOUT ME & VALUES (#about)
        ======================================================== */}
        <section id="about" className="section-padding about-section">
          <Container>
            <div className="section-title-wrap">
              <span className="section-tag">
                <FiTerminal /> Engineering Profile
              </span>
              <h2 className="section-heading">About Me &amp; Core Philosophy</h2>
              <p className="section-subheading">
                Specializing in distributed backend microservices, resilient event pipelines, and scalable enterprise software.
              </p>
            </div>

            <Row className="g-4">
              <Col lg="7">
                <div className="content-card h-100">
                  <h4 className="card-title mb-3">Architectural Focus</h4>
                  <p className="card-text mb-4">{dataabout.aboutme}</p>

                  <div className="about-bullet-grid">
                    <div className="about-bullet">
                      <FiCheckCircle className="bullet-icon text-primary" />
                      <div>
                        <strong>Event-Driven Microservices:</strong> Spring Boot 3, Kafka event pipelines, and OpenFeign inter-service communication.
                      </div>
                    </div>
                    <div className="about-bullet">
                      <FiCheckCircle className="bullet-icon text-primary" />
                      <div>
                        <strong>Warehouse Management (WMS):</strong> Real-world logistics, wave-picking, inventory receiving, and dispatch architectures.
                      </div>
                    </div>
                    <div className="about-bullet">
                      <FiCheckCircle className="bullet-icon text-primary" />
                      <div>
                        <strong>Linux Kernel Telemetry:</strong> Native hardware extraction querying Linux `/sys` interfaces with zero-guesswork precision.
                      </div>
                    </div>
                    <div className="about-bullet">
                      <FiCheckCircle className="bullet-icon text-primary" />
                      <div>
                        <strong>Distributed Systems &amp; Concurrency:</strong> Multi-threaded Spring services, asynchronous message queues, and high-availability enterprise architecture.
                      </div>
                    </div>
                  </div>
                </div>
              </Col>

              <Col lg="5">
                <div className="content-card h-100">
                  <h4 className="card-title mb-3">Languages &amp; Core Values</h4>

                  <h6 className="text-muted text-uppercase small mb-3">Spoken Languages</h6>
                  <div className="languages-chips mb-4">
                    <span className="lang-pill">
                      <strong>English</strong> (Professional Working)
                    </span>
                    <span className="lang-pill">
                      <strong>Telugu</strong> (Native)
                    </span>
                    <span className="lang-pill">
                      <strong>Hindi</strong> (Conversational)
                    </span>
                  </div>

                  <h6 className="text-muted text-uppercase small mb-3">Primary Tech Stack</h6>
                  <div className="d-flex flex-wrap gap-2">
                    {skillGroups.Core.map((skill, idx) => (
                      <span key={idx} className="tech-badge">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </Col>
            </Row>
          </Container>
        </section>

        {/* ========================================================
            SECTION 3: WORK TIMELINE & EXPERIENCE (#experience)
        ======================================================== */}
        <section id="experience" className="section-padding experience-section">
          <Container>
            <div className="section-title-wrap">
              <span className="section-tag">
                <FiBriefcase /> Career Progression
              </span>
              <h2 className="section-heading">Work Experience &amp; Impact</h2>
              <p className="section-subheading">
                Proven track record in designing enterprise microservices, optimizing SQL databases, and engineering robust supply chain software.
              </p>
            </div>

            <div className="timeline-container">
              {worktimeline.map((item, index) => (
                <div key={index} className="timeline-card">
                  <div className="timeline-marker"></div>
                  <div className="timeline-header d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-3">
                    <div>
                      <h4 className="job-title mb-1">{item.jobtitle}</h4>
                      <h5 className="company-name text-muted">
                        <FiMapPin className="me-1 text-primary" />
                        {item.where}
                      </h5>
                    </div>
                    <span className="date-badge">
                      <FiCalendar className="me-1" />
                      {item.date}
                    </span>
                  </div>

                  <div className="timeline-body">
                    {index === 0 ? (
                      <ul className="impact-list">
                        <li>
                          Architected and scaled modular Spring Boot microservices with stateless JWT security, Spring Data JPA, and decoupled database schemas.
                        </li>
                        <li>
                          Engineered mission-critical Warehouse Management System (WMS) workflows covering inventory receiving, storage allocation, wave-picking, packing, and dispatch logistics.
                        </li>
                        <li>
                          Designed and tuned relational schemas in MySQL, implementing indexing strategies, transaction boundaries, and automated schema migrations.
                        </li>
                        <li>
                          Integrated responsive React.js frontends and Electron desktop applications with secure IPC bridges for client-side diagnostic utilities.
                        </li>
                      </ul>
                    ) : (
                      <ul className="impact-list">
                        <li>
                          Trained on full-stack Java/Spring Boot enterprise architectures and modern single-page applications with React.js.
                        </li>
                        <li>
                          Built foundational RESTful API endpoints, validated request payloads, and handled cross-origin CORS configurations.
                        </li>
                        <li>
                          Collaborated on unit testing, database seeding, and CI/CD automated pipeline builds.
                        </li>
                      </ul>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Container>
        </section>

        {/* ========================================================
            SECTION 4: TECHNICAL SKILLS MATRIX (#skills)
        ======================================================== */}
        <section id="skills" className="section-padding skills-section">
          <Container>
            <div className="section-title-wrap">
              <span className="section-tag">
                <FiCode /> Competencies
              </span>
              <h2 className="section-heading">Technical Skills &amp; Domain Expertise</h2>
              <p className="section-subheading">
                Production-grade technologies across backend microservices, distributed data, and high-performance frontend interfaces.
              </p>
            </div>

            <Row className="g-4">
              {Object.entries(skillGroups).map(([category, items], i) => (
                <Col md="6" lg="4" key={i}>
                  <div className="skill-group-card h-100">
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <FiCpu className="text-primary fs-5" />
                      <h5 className="m-0 group-title">{category}</h5>
                    </div>
                    <div className="skill-chips-wrap">
                      {items.map((item, idx) => (
                        <span key={idx} className="skill-chip-tag">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </Col>
              ))}
            </Row>
          </Container>
        </section>

        {/* ========================================================
            SECTION 5: ENGINEERING SERVICES (#services)
        ======================================================== */}
        <section id="services" className="section-padding services-section">
          <Container>
            <div className="section-title-wrap">
              <span className="section-tag">
                <FiLayers /> Architecture Offerings
              </span>
              <h2 className="section-heading">Engineering Services &amp; Capabilities</h2>
              <p className="section-subheading">
                Tailored distributed engineering solutions from greenfield systems architecture to complex warehouse modernization.
              </p>
            </div>

            <Row className="g-4">
              {services.map((srv, idx) => (
                <Col md="6" lg="4" key={idx}>
                  <div className="service-card h-100">
                    <div className="service-icon-box mb-3">
                      {idx === 0 && <FiCpu />}
                      {idx === 1 && <FiServer />}
                      {idx === 2 && <FiCode />}
                      {idx === 3 && <FiLayers />}
                      {idx === 4 && <FiBox />}
                      {idx === 5 && <FiDatabase />}
                    </div>
                    <h5 className="service-title mb-2">{srv.title}</h5>
                    <p className="service-desc">{srv.description}</p>
                  </div>
                </Col>
              ))}
            </Row>
          </Container>
        </section>

        {/* ========================================================
            CUSTOMER SUPPORT & ISSUE TRACKING SECTION (#support)
        ======================================================== */}
        <section id="support" className="section-padding support-section">
          <Container>
            <TicketTracker />
          </Container>
        </section>

        {/* Footer */}
        <footer className="py-4 text-center text-muted border-top border-secondary-subtle">
          <Container>
            <p className="m-0 small">
              &copy; {new Date().getFullYear()} Srikanth Yepalagunta · Full-Stack Systems Architect · Powered by Spring Boot 3 &amp; React.
            </p>
          </Container>
        </footer>
      </div>
    </HelmetProvider>
  );
};
