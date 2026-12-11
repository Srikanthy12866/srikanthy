import React, { useState } from "react";
import "./style.css";
import { Link } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { Container, Row, Col } from "react-bootstrap";
import {
  dataabout,
  meta,
  worktimeline,
  skills,
  services,
  skillGroups,
} from "../../content_option";
import { useTranslation } from 'react-i18next';
import { FiArrowLeft } from "react-icons/fi";

export const About = () => {
  const { t } = useTranslation();
  const [showMore, setShowMore] = useState(false);
  return (
    <HelmetProvider>
      <Container className="About-header">
        <Helmet>
          <meta charSet="utf-8" />
          <title>{`About | ${meta.title}`}</title>
          <meta name="description" content={meta.description} />
        </Helmet>

        {/* Back Link */}
        <div className="mb-3 pt-4">
          <Link to="/" className="back-to-home-link d-inline-flex align-items-center text-decoration-none">
            <FiArrowLeft className="me-2" />
            <span>Back to Portfolio Overview</span>
          </Link>
        </div>

        <Row className="mb-4 mt-2">
          <Col lg="8">
            <h1 className="display-4 mb-4">{t('about_me_title')}</h1>
            <hr className="t_border my-4 ml-0 text-left" />
          </Col>
        </Row>
        <Row className="sec_sp">
          <Col lg="5">
            <h3 className="color_sec py-4">{t('a_bit_about_myself')}</h3>
          </Col>
          <Col lg="7" className="d-flex align-items-center">
            <div>
              <p>{t('about_description')}</p>
            </div>
          </Col>
        </Row>
        <Row className="sec_sp">
          <Col lg="5">
            <h3 className="color_sec py-4">{t('spoken_languages')}</h3>
          </Col>
          <Col lg="7" className="d-flex align-items-center">
            <div>
              <ul>
                <li>English</li>
                <li>Telugu</li>
                <li>Hindi</li>
              </ul>
            </div>
          </Col>
        </Row>
        {/* <Row className=" sec_sp">
          <Col lg="5">
            <h3 className="color_sec py-4">{t('work_timeline')}</h3>
          </Col>
          <Col lg="7">
            <table className="table caption-top">
              <tbody>
                {worktimeline.map((data, i) => {
                  return (
                    <tr key={i}>
                      <th scope="row">{data.jobtitle}</th>
                      <td>{data.where}</td>
                      <td>{data.date}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Col>
        </Row> */}
        <Row className="sec_sp">
          <Col lg="5">
            <h3 className="color_sec py-4">Skills</h3>
          </Col>
          <Col lg="7">
            <div className="core-skills">
              {skillGroups.Core.map((s, i) => (
                <span key={i} className="skill-badge">
                  {s}
                </span>
              ))}
            </div>

            <div className="more-skills">
              <button
                className="more-toggle btn btn-link p-0"
                onClick={() => setShowMore((v) => !v)}
              >
                {showMore ? "Hide other skills" : "Show other skills"}
              </button>

              {showMore && (
                <div className="skill-groups">
                  {Object.entries(skillGroups)
                    .filter(([k]) => k !== "Core")
                    .map(([group, items]) => (
                      <div key={group} className="skill-group">
                        <h6 className="skill-group-title">{group}</h6>
                        <div className="skill-group-items">
                          {items.map((it, idx) => (
                            <span key={idx} className="skill-chip">
                              {it}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </Col>
        </Row>
        <Row className="sec_sp">
          <Col lang="5">
            <h3 className="color_sec py-4">services</h3>
          </Col>
          <Col lg="7">
            {services.map((data, i) => {
              return (
                <div className="service_ py-4" key={i}>
                  <h5 className="service__title">{data.title}</h5>
                  <p className="service_desc">{data.description}</p>
                </div>
              );
            })}
          </Col>
        </Row>
      </Container>
    </HelmetProvider>
  );
};
