import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiHome,
  FiPackage,
  FiInfo,
  FiList,
  FiLifeBuoy,
  FiMessageCircle,
  FiMessageSquare,
  FiBriefcase,
  FiFileText,
  FiShield,
  FiUsers,
  FiUser,
  FiLogOut,
  FiChevronsLeft,
  FiChevronsRight,
  FiMenu,
  FiX,
  FiBarChart2,
  FiLayers,
  FiKey,
  FiMail,
  FiHeart,
  FiCpu,
} from "react-icons/fi";
import { logotext } from "../../content_option";
import Themetoggle from "../themetoggle";
import { authService } from "../../utils/authService";
import "./UserSideNav.css";

const SIDEBAR_STORAGE_KEY = "gs_sidenav_collapsed";

function getInitials(name, email) {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function UserSideNav({ session, unreadChat = 0 }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "true") return true;
      if (saved === "false") return false;
      return typeof window !== "undefined" ? window.innerWidth < 1100 : false;
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = Boolean(session?.isAdmin || session?.hasAdminAccess);
  const userName = session?.user?.name || session?.user?.email?.split("@")[0] || "User";
  const userRoleLabel = isAdmin ? "Admin" : "User";
  const initials = getInitials(userName, session?.user?.email);

  // Auto-collapse sidebar on /chat for maximum space (both Admin & Client),
  // and restore saved preference when leaving /chat.
  useEffect(() => {
    const isChatRoute = location.pathname === "/chat" || location.pathname === "/admin/chat";
    if (isChatRoute) {
      setCollapsed(true);
      setMobileOpen(false);
    } else {
      try {
        const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
        if (saved === "true") setCollapsed(true);
        else if (saved === "false") setCollapsed(false);
        else setCollapsed(typeof window !== "undefined" ? window.innerWidth < 1100 : false);
      } catch {
        setCollapsed(false);
      }
    }
  }, [location.pathname]);

  // Sync body layout classes so main content shifts cleanly beside the vertical rail
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    document.body.classList.add("has-auth-sidebar");
    document.body.classList.toggle("has-auth-sidebar-collapsed", collapsed);
    return () => {
      document.body.classList.remove("has-auth-sidebar");
      document.body.classList.remove("has-auth-sidebar-collapsed");
    };
  }, [collapsed]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleLogout = async () => {
    await authService.logout();
    setMobileOpen(false);
    navigate("/");
  };

  const params = new URLSearchParams(location.search);
  const currentTab = params.get("tab") || "";
  const effectiveContactTab = currentTab || (isAdmin ? "registry" : "contact");

  const isRouteActive = (item) => {
    if (item.path && item.tab) {
      return location.pathname === item.path && currentTab === item.tab;
    }
    if (item.tab) {
      return location.pathname === "/contact" && effectiveContactTab === item.tab;
    }
    if (item.to === "/admin/tickets") {
      return (location.pathname === "/admin" || location.pathname === "/admin/tickets") && !currentTab;
    }
    return location.pathname === item.to;
  };

  const overviewItems = [
    { key: "home", label: "Home", to: "/", icon: FiHome },
    { key: "products", label: "Products", to: "/products", icon: FiPackage },
    { key: "about", label: "About", to: "/about", icon: FiInfo },
  ];

  const workspaceItems = isAdmin
    ? [
        {
          key: "admin-tickets",
          label: "All Tickets",
          to: "/admin/tickets",
          icon: FiLayers,
        },
        {
          key: "admin-users",
          label: "User Management",
          to: "/admin/users",
          icon: FiUsers,
        },
        {
          key: "admin-contacts",
          label: "Commercial Proposals",
          to: "/admin/contacts",
          icon: FiBriefcase,
        },
        {
          key: "chat",
          label: "Chat",
          to: "/chat",
          icon: FiMessageCircle,
          badge: unreadChat > 0 ? unreadChat : null,
        },
        {
          key: "admin-grievances",
          label: "Grievances",
          to: "/admin/grievances",
          icon: FiFileText,
        },
        {
          key: "admin-donations",
          label: "Sponsorships",
          to: "/admin/donations",
          icon: FiHeart,
        },
        {
          key: "admin-ai",
          label: "AI Approvals",
          to: "/admin/ai",
          icon: FiCpu,
        },
      ]
    : [
        {
          key: "tickets",
          label: "My Tickets",
          to: "/contact?tab=registry",
          tab: "registry",
          icon: FiList,
        },
        {
          key: "submit-ticket",
          label: "Submit Ticket",
          to: "/contact?tab=ticket",
          tab: "ticket",
          icon: FiLifeBuoy,
        },
        {
          key: "chat",
          label: "Chat",
          to: "/chat",
          icon: FiMessageCircle,
          badge: unreadChat > 0 ? unreadChat : null,
        },
        {
          key: "collab",
          label: "Collaboration",
          to: "/contact?tab=collab",
          tab: "collab",
          icon: FiBriefcase,
        },
        {
          key: "grievance",
          label: "File Grievance",
          to: "/contact?tab=grievance",
          tab: "grievance",
          icon: FiFileText,
        },
        {
          key: "donate",
          label: "Sponsor / Support",
          to: "/sponsor",
          icon: FiHeart,
        },
      ];

  const renderGroup = (title, items) => (
    <div className="user-sidenav__group">
      {!collapsed && <div className="user-sidenav__group-label">{title}</div>}
      <ul className="user-sidenav__list">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isRouteActive(item);
          return (
            <li key={item.key}>
              <Link
                to={item.to}
                className={`user-sidenav__item ${active ? "is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                title={collapsed ? item.label : undefined}
              >
                <span className="user-sidenav__icon-box">
                  <Icon size={17} />
                  {item.badge ? (
                    <span className="user-sidenav__badge">{item.badge > 99 ? "99+" : item.badge}</span>
                  ) : null}
                </span>
                {!collapsed && <span className="user-sidenav__label">{item.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <>
      {/* Mobile floating menu trigger */}
      <button
        type="button"
        className="user-sidenav__mobile-trigger"
        onClick={() => setMobileOpen((o) => !o)}
        aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
        {unreadChat > 0 && !mobileOpen && (
          <span className="user-sidenav__mobile-dot" aria-label={`${unreadChat} unread messages`} />
        )}
      </button>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="user-sidenav__backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`user-sidenav ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-mobile-open" : ""}`}
        aria-label="Authenticated user side navigation"
      >
        {/* Top brand + collapse toggle */}
        <div className="user-sidenav__top">
          {!collapsed && (
            <Link to="/" className="user-sidenav__brand" title="Go to Home">
              {logotext}
            </Link>
          )}
          <button
            type="button"
            className="user-sidenav__toggle"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand side navigation" : "Collapse side navigation"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <FiChevronsRight size={18} /> : <FiChevronsLeft size={18} />}
          </button>
        </div>

        {/* Scrollable nav sections */}
        <nav className="user-sidenav__nav" aria-label="Primary navigation">
          {!isAdmin && (
            <>
              {renderGroup("Overview", overviewItems)}
              <div className="user-sidenav__divider" />
            </>
          )}
          {renderGroup(isAdmin ? "Administration" : "Workspace", workspaceItems)}
        </nav>

        {/* Bottom accent dock (Quick Actions + User Profile Card) */}
        <div className="user-sidenav__footer">
          <div className="user-sidenav__quick-actions">
            <div className="user-sidenav__theme-slot" title="Switch Theme">
              <Themetoggle />
            </div>
            <Link
              to="/profile"
              className={`user-sidenav__action-btn ${location.pathname === "/profile" ? "is-active" : ""}`}
              title="My Profile"
              aria-label="My Profile"
            >
              <FiUser size={16} />
            </Link>
            <button
              type="button"
              className="user-sidenav__action-btn is-logout"
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
            >
              <FiLogOut size={16} />
            </button>
          </div>

          <Link
            to="/profile"
            className="user-sidenav__user-card"
            title={`${userName} (${userRoleLabel})`}
          >
            <span className="user-sidenav__avatar">
              {initials}
              <span className="user-sidenav__online-dot" aria-hidden="true" />
            </span>
            {!collapsed && (
              <span className="user-sidenav__user-meta">
                <span className="user-sidenav__user-name">{userName}</span>
                <span className="user-sidenav__user-role">{userRoleLabel}</span>
              </span>
            )}
          </Link>
        </div>
      </aside>
    </>
  );
}

export default UserSideNav;
