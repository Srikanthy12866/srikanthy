import React, { useState, useEffect } from "react";
import "./style.css";
import { Link } from "react-router-dom";
import { FiShield, FiMessageCircle, FiList, FiUser } from "react-icons/fi";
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

  // WhatsApp-style live presence heartbeat for every authenticated user and admin
  useEffect(() => {
    if (!session.isAuthenticated) return undefined;

    const beat = () => {
      if (document.visibilityState !== "hidden") {
        authService.sendPresenceHeartbeat();
      }
    };
    beat();
    const timer = setInterval(beat, 30000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") beat();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [session.isAuthenticated, session.user?.email]);

  const canAccessChat =
    !session.isAuthenticated ||
    session.hasAssetAccess("asset:chat:client") ||
    session.hasAssetAccess("asset:chat:admin");

  useEffect(() => {
    if (!session.isAuthenticated || !canAccessChat) {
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
  }, [session.isAuthenticated, session.user?.email, canAccessChat]);

  const showClientTicketsMenu =
    session.isAuthenticated &&
    (session.hasClientAccess || session.hasAssetAccess("asset:tickets:client"));
  const showClientChatMenu =
    !session.isAuthenticated ||
    session.hasClientAccess ||
    session.hasAssetAccess("asset:chat:client");
  const showAdminConsoleMenu =
    !session.isAuthenticated || session.hasAdminAccess;

  return (
    <>
      <header className="fixed-top site__header">
        <div className="d-flex align-items-center justify-content-between">
          <Link className="navbar-brand nav_ac" to="/">
            {logotext}
          </Link>
          <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
            {/* Client Menus: Visible to Clients AND to Admins who have Client permissions */}
            {showClientTicketsMenu && (
              <Link
                to="/contact?tab=registry"
                className="header-admin-pill"
                title="Client Menu: My Tickets & Status"
              >
                <FiList size={15} />
                <span className="d-none d-sm-inline">My Tickets</span>
              </Link>
            )}

            {showClientChatMenu && (
              <Link
                to="/chat"
                className="header-admin-pill"
                title={
                  session.hasAdminAccess && session.hasClientAccess
                    ? "Encrypted Chat (Admin & Client Access)"
                    : "Client Menu: Encrypted Direct Chat"
                }
              >
                <FiMessageCircle size={15} />
                <span className="d-none d-sm-inline">
                  {session.isAuthenticated && session.hasClientAccess ? "Client Chat" : "Chat"}
                </span>
                {unreadChat > 0 && (
                  <span className="badge bg-danger rounded-pill" style={{ fontSize: "0.7rem" }}>
                    {unreadChat}
                  </span>
                )}
              </Link>
            )}

            {/* Authenticated User Read-Only Profile Link */}
            {session.isAuthenticated && (
              <Link
                to="/profile"
                className="header-admin-pill"
                title={`View Profile (${session.user?.email || ""})`}
              >
                <FiUser size={15} />
                <span className="d-none d-sm-inline">Profile</span>
              </Link>
            )}

            {/* Admin Menu: Visible to Guests (Admin Login) and Admins */}
            {showAdminConsoleMenu && (
              <Link
                to="/admin"
                className={`header-admin-pill ${session.hasAdminAccess ? "is-admin-active" : ""}`}
                title={
                  session.hasAdminAccess
                    ? session.hasClientAccess
                      ? "Admin Console (Active Access: ADMIN + CLIENT)"
                      : "Admin Console (Active Access: ADMIN)"
                    : "Login as Administrator"
                }
              >
                <FiShield size={15} />
                <span>
                  {session.hasAdminAccess
                    ? session.hasClientAccess
                      ? "Admin + Client"
                      : "Admin Console"
                    : "Admin Login"}
                </span>
              </Link>
            )}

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
