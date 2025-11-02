import React, { ReactNode, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useThemeStore } from "../zustand/themeStore";

// Import all sidebar components
import UserSidebar from "../common/userSidebar";
import AdminSidebar from "../common/adminSidebar";
import SuperAdminSidebar from "../common/superAdminSidebar";
import AppHeader from "../common/AppHeader";

interface DashboardLayoutProps {
  children: ReactNode;
  forceRole?: "user" | "admin" | "superAdmin";
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, forceRole }) => {
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const { userRole } = useAuth();
  const isDarkMode = useThemeStore((state) => state.isDarkMode);

  const toggleSidebar = () => {
    setSidebarVisible((prevState) => !prevState);
  };

  useEffect(() => {
    const handleSidebarClose = () => setSidebarVisible(false);
    window.addEventListener("sidebarClose", handleSidebarClose);
    return () => window.removeEventListener("sidebarClose", handleSidebarClose);
  }, []);

  // Determine which sidebar to render based on role
  const renderSidebar = () => {
    const currentRole = forceRole || userRole;
    
    const sidebarProps = { isVisible: sidebarVisible };
    
    switch (currentRole) {
      case "admin":
        return <AdminSidebar {...sidebarProps} />;
      case "superAdmin":
        return <SuperAdminSidebar {...sidebarProps} />;
      case "user":
      default:
        return <UserSidebar {...sidebarProps} />;
    }
  };

  return (
    <div
      className={`layout ${sidebarVisible ? "sidebar-open" : "sidebar-closed"}`}
    >
      <div
        className="wrapper"
        style={{
          background: isDarkMode ? "#0a0a0a" : "#1a0e24",
        }}
      >
        {renderSidebar()}
        <AppHeader toggleSidebar={toggleSidebar} isVisible={sidebarVisible} />
        <div className="flex-grow-1 dashboard-main-body">
          <main>{children}</main>
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;