import React, { useState, useEffect } from "react";
import "./style.css";
import { Link } from "react-router-dom";
import { FiShield, FiMessageCircle } from "react-icons/fi";
import { logotext, contactConfig } from "../content_option";
import Themetoggle from "../components/themetoggle";
import { authService } from "../utils/authService";

const Headermain = () => {
  const [session, setSession] = useState(() => authService.getSession());
  const [unreadChat, setUnreadChat] = useState(0);

  useEffect(() => {
    const unsubscribe = authService.subscribe(setSession);
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!session.isAuthenticated) {
      setUnreadChat(0);
      return undefined;
    }

    let cancelled = false;
    const pollUnread = async () => {
      try {
        const res = await authService.authorizedFetch(`${contactConfig.chatBaseEndpoint}/notifications/unread`, {
          method: "GET",
        });
        if (!cancelled && res.ok) {
          const data = await res.json();
          setUnreadChat(Number(data.unreadCount || 0));
        }
      } catch {
        // Ignore transient network errors
      }
    };

    pollUnread();
    const timer = setInterval(pollUnread, 20000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [session.isAuthenticated, session.user?.email]);

  return (
    <>
      <header className="fixed-top site__header">
        <div className="d-flex align-items-center justify-content-between">
          <Link className="navbar-brand nav_ac" to="/">
            {logotext}
          </Link>
          <div className="d-flex align-items-center gap-2">
            <Link
              to="/chat"
              className="header-admin-pill"
              title="Encrypted Direct Chat"
            >
              <FiMessageCircle size={15} />
              <span>Chat</span>
              {unreadChat > 0 && (
                <span className="badge bg-danger rounded-pill" style={{ fontSize: "0.7rem" }}>
                  {unreadChat}
                </span>
              )}
            </Link>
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
