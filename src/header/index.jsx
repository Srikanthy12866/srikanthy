import React, { useState, useEffect } from "react";
import "./style.css";
import { Link } from "react-router-dom";
import { FiShield } from "react-icons/fi";
import { logotext } from "../content_option";
import Themetoggle from "../components/themetoggle";
import { authService } from "../utils/authService";

const Headermain = () => {
  const [session, setSession] = useState(() => authService.getSession());

  useEffect(() => {
    const unsubscribe = authService.subscribe(setSession);
    return unsubscribe;
  }, []);

  return (
    <>
      <header className="fixed-top site__header">
        <div className="d-flex align-items-center justify-content-between">
          <Link className="navbar-brand nav_ac" to="/">
            {logotext}
          </Link>
          <div className="d-flex align-items-center gap-2">
            <Link
              to="/admin"
              className={`header-admin-pill ${session.isAdmin ? "is-admin-active" : ""}`}
              title={session.isAdmin ? "Open Admin Dashboard" : "Login as Administrator"}
            >
              <FiShield size={15} />
              <span>{session.isAdmin ? "Admin Console" : "Admin Login"}</span>
            </Link>
            <Themetoggle />
          </div>
        </div>
      </header>
      <div className="br-top"></div>
      <div className="br-bottom"></div>
      <div className="br-left"></div>
      <div className="br-right"></div>
    </>
  );
};

export default Headermain;
