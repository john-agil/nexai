import React, { useState, useEffect } from "react";
import { FaAngleRight, FaAngleLeft } from "react-icons/fa6";
import adminImage from "../assets/image/admin/allImage";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "../zustand/userDetailsStore";
import Notification from "./notifications";
import SmSNotification from "./SMSnotifications";
import { apiConfig } from "../utils/apiConfig";
import { useThemeStore } from "../zustand/themeStore";
import { MdOutlineLightMode } from "react-icons/md";
import { PiPlugsConnectedFill } from "react-icons/pi";
import { RxDashboard } from "react-icons/rx";
import { SiLivechat } from "react-icons/si";
import { RiSecurePaymentLine, RiLogoutCircleRLine } from "react-icons/ri";
import { TbCurrencyDollar } from "react-icons/tb";
import { useAuth } from "../context/AuthContext";
interface AppHeaderProps {
  toggleSidebar: () => void;
  isVisible: boolean;
}

// Menu config for each role
const menuConfig: Record<
  string,
  { title: string; icon: JSX.Element; path: string }[]
> = {
  user: [
    { title: "Dashboard", icon: <RxDashboard />, path: "/dashboard" },
    {
      title: "Support",
      icon: <img src={adminImage.FaqIcon} alt="Support" />,
      path: "/supports",
    },
    { title: "MCP Setting", icon: <SiLivechat />, path: "/mcp-server-setting" },
  ],
  admin: [
    { title: "Admin Dashboard", icon: <RxDashboard />, path: "/admin" },
    {
      title: "Widget Setting",
      icon: <PiPlugsConnectedFill />,
      path: "/plugin-list",
    },
    {
      title: "Support",
      icon: <img src={adminImage.FaqIcon} alt="Support" />,
      path: "/admin-ticket-token",
    },
    { title: "Payment", icon: <RiSecurePaymentLine />, path: "/admin-orders" },
    { title: "Live Chat", icon: <SiLivechat />, path: "/admin-live-chat" },
    { title: "Affiliate", icon: <TbCurrencyDollar />, path: "/affiliate" },
  ],
  superAdmin: [
    {
      title: "Super Admin Dashboard",
      icon: <RxDashboard />,
      path: "/super-admin",
    },
    {
      title: "Manage Users",
      icon: <PiPlugsConnectedFill />,
      path: "/manage-users",
    },
    { title: "Reports", icon: <RiSecurePaymentLine />, path: "/reports" },
    { title: "Affiliate", icon: <TbCurrencyDollar />, path: "/affiliate" },
  ],
};

const AppHeader: React.FC<AppHeaderProps> = ({ toggleSidebar, isVisible }) => {
  const [profileTimeout, setProfileTimeout] = useState<number | null>(null);
  const isDarkMode = useThemeStore((state) => state.isDarkMode);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const [profileOpen, setProfileOpen] = useState(false);
  const userData = useUserStore((state) => state.userData);

  const navigate = useNavigate();

  const { userRole } = useAuth();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    sessionStorage.clear();
    navigate("/login");
  };

  const handleProfileMouseEnter = () => {
    if (profileTimeout) clearTimeout(profileTimeout);
    setProfileOpen(true);
  };

  const handleProfileMouseLeave = () => {
    const timeout = window.setTimeout(() => {
      setProfileOpen(false);
    }, 100);
    setProfileTimeout(timeout);
  };

  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 80);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`app-header ${isScrolled ? "scrolled" : ""}`}>
      <div className="header-left">
        <button className="sidebar-toggle" onClick={toggleSidebar}>
          {isVisible ? <FaAngleLeft /> : <FaAngleRight />}
        </button>
      </div>

      <div className="header-right">
        <SmSNotification toggleSidebar={toggleSidebar} isVisible={isVisible} />
        <Notification toggleSidebar={toggleSidebar} isVisible={isVisible} />

        <div
          className="admin-header-notification"
          onClick={toggleTheme}
          style={{ cursor: "pointer" }}
        >
          {isDarkMode ? (
            <MdOutlineLightMode size={24} color="white" />
          ) : (
            <img
              src={adminImage.lightModeIcon}
              alt="Theme Icon"
              className="notification-icon"
            />
          )}
        </div>

        <div
          className="header-user-section"
          onMouseEnter={handleProfileMouseEnter}
          onMouseLeave={handleProfileMouseLeave}
        >
          <div className="profile-container">
            <img
              src={`${apiConfig.imageUrl}${userData?.image}`}
              alt="User Icon"
              className="profile-avatar-icon"
            />

            {profileOpen && (
              <div className="profile-popup">
                <div className="profile-header">
                  <h3>My Profile</h3>
                </div>
                <div className="profile-info">
                  <div className="profile-avatar">
                    <img
                      src={`${apiConfig.imageUrl}${userData?.image}`}
                      alt="User Icon"
                    />
                  </div>
                  <div className="profile-details">
                    <h4>{userData?.name}</h4>
                    <p>{userData?.email}</p>
                    <div
                      onClick={() => navigate("/settings")}
                      className="edit-profile-link"
                    >
                      Edit Profile
                    </div>
                  </div>
                </div>

                {/* Show progress only for user role */}
                {userRole === "user" && (
                  <div className="profile-progress">
                    <div className="progress-bar">
                      <div className="progress-filled"></div>
                    </div>
                    <div className="credits-info">
                      <h5>12345/12345 credits left</h5>
                      <button
                        className="upgrade-button"
                        onClick={() => navigate("/pricingplan")}
                      >
                        <span className="plus-icon">
                          <img src={adminImage.StarPlanIcon} alt="Upgrade" />
                        </span>
                        Upgrade
                      </button>
                    </div>
                  </div>
                )}

                <div className="menu-divider"></div>

                <div className="profile-menu">
                  <ul>
                    {menuConfig[userRole]?.map((item, index) => (
                      <li key={index} onClick={() => navigate(item.path)}>
                        <span className="menu-icon">{item.icon}</span>{" "}
                        {item.title}
                      </li>
                    ))}
                  </ul>

                  <div className="menu-divider02"></div>

                  <ul>
                    <li onClick={handleLogout} className="logout-item">
                      <span className="menu-icon">
                        <RiLogoutCircleRLine />
                      </span>{" "}
                      Logout
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
