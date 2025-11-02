import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { SidebarUserItems } from "../DataList/SideMenu";
import adminImage from "../assets/image/admin/allImage";
import { useNavigate } from "react-router-dom";
import {
  MdOutlineKeyboardArrowUp,
  MdOutlineKeyboardArrowDown,
} from "react-icons/md";

interface AppSidebarProps {
  isVisible: boolean;
}

const UserSidebar: React.FC<AppSidebarProps> = ({ isVisible }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });
  const [isTooltipHovered, setIsTooltipHovered] = useState(false);
  const [hideTimeout, setHideTimeout] = useState<ReturnType<
    typeof setTimeout
  > | null>(null);

  useEffect(() => {
    SidebarUserItems.forEach((section, sectionIndex) => {
      section.items.forEach((item, itemIndex) => {
        if (item.subItems) {
          const hasActiveSubItem = item.subItems.some(
            (subItem) => subItem.path === location.pathname
          );
          if (hasActiveSubItem) {
            const globalItemIndex = sectionIndex * 100 + itemIndex;
            setActiveMenu(globalItemIndex);
          }
        }
      });
    });
  }, [location.pathname]);

  const toggleSubMenu = (index: number) => {
    setActiveMenu(activeMenu === index ? null : index);
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 0);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleClose = () => {
    const event = new CustomEvent("sidebarClose");
    window.dispatchEvent(event);
  };

  // Clear any existing timeout
  const clearHideTimeout = () => {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      setHideTimeout(null);
    }
  };

  // Enhanced mouse enter handler with better hover management
  const handleMouseEnter = (
    item: any,
    event: React.MouseEvent<HTMLDivElement>
  ) => {
    if (!isVisible) {
      clearHideTimeout(); // Clear any pending hide timeout

      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      setHoveredItem(`${item.label}_${Date.now()}`); // Unique identifier
      setTooltipPosition({
        top: rect.top + rect.height / 2,
        left: rect.right + 25,
      });

      console.log("Hovering item:", item.label); // Debug log
    }
  };

  const handleMouseLeave = () => {
    if (!isVisible && !isTooltipHovered) {
      // Only hide if tooltip is not being hovered
      const timeout = setTimeout(() => {
        if (!isTooltipHovered) {
          setHoveredItem(null);
        }
      }, 300);
      setHideTimeout(timeout);
      console.log("Mouse left item"); // Debug log
    }
  };

  // Keep tooltip visible when hovering over it
  const handleTooltipMouseEnter = () => {
    clearHideTimeout(); // Cancel hide timeout
    setIsTooltipHovered(true);
    console.log("Mouse entered tooltip");
  };

  const handleTooltipMouseLeave = () => {
    setIsTooltipHovered(false);
    // Small delay to allow moving back to original item
    const timeout = setTimeout(() => {
      setHoveredItem(null);
    }, 200);
    setHideTimeout(timeout);
    console.log("Mouse left tooltip");
  };

  // Create tooltip component with clickable links
  const TooltipComponent = ({
    item,
    isSubmenu = false,
  }: {
    item: any;
    isSubmenu?: boolean;
  }) => {
    if (!hoveredItem || !hoveredItem.startsWith(item.label)) return null;

    return (
      <div
        style={{
          position: "fixed",
          left: `${tooltipPosition.left}px`,
          top: `${tooltipPosition.top}px`,
          transform: "translateY(-50%)",
          background: isSubmenu ? "#343e5733" : "#343e5733",
          backdropFilter: "blur(20px)",
          color: "#ffffff",
          padding: isSubmenu ? "12px 16px" : "8px 12px",
          borderRadius: "8px",
          fontSize: "13px",
          fontWeight: "500",
          zIndex: 99999,
          pointerEvents: "auto", // Enable pointer events
          border: isSubmenu
            ? "1px solid rgba(108, 82, 255, 0.2)"
            : "1px solid rgba(255, 255, 255, 0.1)",
          boxShadow: isSubmenu
            ? "0 8px 32px rgba(29, 27, 41, 0.36)"
            : "0 8px 32px rgba(0, 0, 0, 0.4)",
          maxWidth: "240px",
          wordWrap: "break-word",
          whiteSpace: isSubmenu ? "normal" : "nowrap",
          lineHeight: isSubmenu ? "1.4" : "normal",
        }}
        onMouseEnter={handleTooltipMouseEnter}
        onMouseLeave={handleTooltipMouseLeave}
      >
        {/* Main item link for simple tooltips */}
        {!isSubmenu ? (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
            <Link
              to={item.path}
              style={{
                color: "#ffffff",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                padding: "4px 0",
                flex: 1
              }}
              onClick={() => {
                clearHideTimeout();
                setHoveredItem(null);
              }}
            >
              {item.label}
            </Link>
            {item.isNew && (
              <span style={{
                backgroundColor: "#ff4757",
                color: "#fff",
                fontSize: "9px",
                fontWeight: "600",
                padding: "2px 6px",
                borderRadius: "10px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                flexShrink: 0
              }}>
                NEW
              </span>
            )}
          </div>
        ) : (
          <>
            <div
              style={{
                fontWeight: "600",
                marginBottom: "8px",
                color: "#6c52ff",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%"
              }}
            >
              <span>{item.label}</span>
              {item.isNew && (
                <span style={{
                  backgroundColor: "#ff4757",
                  color: "#fff",
                  fontSize: "9px",
                  fontWeight: "600",
                  padding: "2px 6px",
                  borderRadius: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                  flexShrink: 0
                }}>
                  NEW
                </span>
              )}
            </div>
            {item.subItems &&
              item.subItems.map((subItem: any, index: number) => (
                <Link
                  key={index}
                  to={subItem.path}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "12px",
                    opacity: 0.9,
                    marginBottom: "4px",
                    paddingLeft: "8px",
                    borderLeft: "2px solid rgba(108, 82, 255, 0.3)",
                    paddingTop: "4px",
                    paddingBottom: "4px",
                    color: "#ffffff",
                    textDecoration: "none",
                    transition: "all 0.2s ease",
                    width: "100%"
                  }}
                  onMouseEnter={(e) => {
                    (e.target as HTMLElement).style.backgroundColor =
                      "rgba(69, 50, 177, 0.34)";
                    (e.target as HTMLElement).style.color = "#6c52ff";
                  }}
                  onMouseLeave={(e) => {
                    (e.target as HTMLElement).style.backgroundColor =
                      "transparent";
                    (e.target as HTMLElement).style.color = "#ffffff";
                  }}
                  onClick={() => {
                    clearHideTimeout();
                    setHoveredItem(null);
                  }}
                >
                  <span>• {subItem.label}</span>
                  {subItem.isNew && (
                    <span style={{
                      backgroundColor: "#ff4757",
                      color: "#fff",
                      fontSize: "8px",
                      fontWeight: "600",
                      padding: "1px 4px",
                      borderRadius: "8px",
                      textTransform: "uppercase",
                      letterSpacing: "0.3px",
                      flexShrink: 0
                    }}>
                      NEW
                    </span>
                  )}
                </Link>
              ))}
          </>
        )}
      </div>
    );
  };

  return (
    <div className={`sidebar ${isVisible ? "visible" : "hidden"} relative`}>
      {isVisible && (
        <button onClick={handleClose} className="sidebar-close-btn">
          ✕
        </button>
      )}

      <ul className="sidebar-menu">
        <li className={`admin-sidebar-logo ${scrolled ? "scrolled" : ""}`}>
          <Link to="/dashboard">
            <img
              src={adminImage.ChatAgentIcon}
              alt="Smart AI"
              className="sidebar-icon"
            />
            <h2 className="sidebar-text"> NexAI</h2>
          </Link>
        </li>

        {SidebarUserItems.map((section, sectionIndex) => (
          <React.Fragment key={sectionIndex}>
            <div className="dashboard-sidebar-divider"></div>
            <li>
              <h3 className="site-bar-title">{section.title}</h3>
            </li>
            {section.items.map((item, itemIndex) => {
              const globalItemIndex = sectionIndex * 100 + itemIndex;
              const hasSubItems =
                Array.isArray(item.subItems) && item.subItems.length > 0;
              const isOpen = activeMenu === globalItemIndex;
              const isActive = location.pathname === item.path;
              const hasActiveSubItem = item.subItems?.some(
                (subItem) => subItem.path === location.pathname
              );

              return (
                <li
                  key={`${sectionIndex}-${itemIndex}`}
                  className="sidebar-menu-item"
                >
                  {hasSubItems ? (
                    <>
                      <div
                        className={`sidebar-item has-submenu ${
                          isActive ? "active" : ""
                        } ${hasActiveSubItem ? "has-active-subitem" : ""}`}
                        onClick={() => toggleSubMenu(globalItemIndex)}
                        style={{ cursor: "pointer" }}
                        onMouseEnter={(e) => handleMouseEnter(item, e)}
                        onMouseLeave={handleMouseLeave}
                      >
                        <div className="menu-content" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                          <div style={{ display: "flex", alignItems: "center" }}>
                            <span className="sidebar-icon">{item.icon}</span>
                            <span className="sidebar-text">{item.label}</span>
                          </div>
                          {item.isNew && (
                            <span 
                              className="new-badge"
                              style={{
                                backgroundColor: "#ff4757",
                                color: "#fff",
                                fontSize: "9px",
                                fontWeight: "600",
                                padding: "2px 6px",
                                borderRadius: "10px",
                                textTransform: "uppercase",
                                letterSpacing: "0.5px",
                                animation: "pulse 2s infinite",
                                flexShrink: 0
                              }}
                            >
                              NEW
                            </span>
                          )}
                        </div>
                        <div className="arrow-container">
                          <span className="submenu-arrow">
                            {isOpen ? (
                              <MdOutlineKeyboardArrowUp />
                            ) : (
                              <MdOutlineKeyboardArrowDown />
                            )}
                          </span>
                        </div>

                        {isVisible && (
                          <div className="sidebar-tooltip">
                            <div className="tooltip-content">
                              <div className="tooltip-title">{item.label}</div>
                              {hasSubItems &&
                                item.subItems?.map((subItem, subIndex) => (
                                  <Link
                                    key={subIndex}
                                    to={subItem.path}
                                    className={`tooltip-subitem ${
                                      location.pathname === subItem.path
                                        ? "active"
                                        : ""
                                    }`}
                                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}
                                  >
                                    <div style={{ display: "flex", alignItems: "center" }}>
                                      {subItem.icon && (
                                        <span className="tooltip-subicon">
                                          {subItem.icon}
                                        </span>
                                      )}
                                      <span>{subItem.label}</span>
                                    </div>
                                    {subItem.isNew && (
                                      <span 
                                        style={{
                                          backgroundColor: "#ff4757",
                                          color: "#fff",
                                          fontSize: "8px",
                                          fontWeight: "600",
                                          padding: "1px 4px",
                                          borderRadius: "8px",
                                          textTransform: "uppercase",
                                          letterSpacing: "0.3px",
                                          flexShrink: 0
                                        }}
                                      >
                                        NEW
                                      </span>
                                    )}
                                  </Link>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                      {!isVisible && (
                        <TooltipComponent item={item} isSubmenu={true} />
                      )}
                    </>
                  ) : (
                    <>
                      <Link to={item.path} className="sidebar-link">
                        <div
                          className={`sidebar-item ${isActive ? "active" : ""}`}
                          onMouseEnter={(e) => handleMouseEnter(item, e)}
                          onMouseLeave={handleMouseLeave}
                          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}
                        >
                          <div style={{ display: "flex", alignItems: "center" }}>
                            {item.icon &&
                              (typeof item.icon === "string" ? (
                                <img
                                  src={item.icon}
                                  alt={item.label}
                                  className="sidebar-icon"
                                />
                              ) : (
                                <span className="sidebar-icon">{item.icon}</span>
                              ))}
                            <span className="sidebar-text">{item.label}</span>
                          </div>
                          {item.isNew && (
                            <span 
                              className="new-badge"
                              style={{
                                backgroundColor: "#ff4757",
                                color: "#fff",
                                fontSize: "9px",
                                fontWeight: "600",
                                padding: "2px 6px",
                                borderRadius: "10px",
                                textTransform: "uppercase",
                                letterSpacing: "0.5px",
                                animation: "pulse 2s infinite",
                                flexShrink: 0
                              }}
                            >
                              NEW
                            </span>
                          )}
                          {isVisible && (
                            <div className="sidebar-tooltip simple-tooltip">
                              <div className="tooltip-content">
                                {item.label}
                              </div>
                            </div>
                          )}
                        </div>
                      </Link>

                      {!isVisible && (
                        <TooltipComponent item={item} isSubmenu={false} />
                      )}
                    </>
                  )}

                  {hasSubItems && isVisible && (
                    <ul className={`sidebar-submenu ${isOpen ? "open" : ""}`}>
                      {item.subItems?.map((subItem, subIndex) => {
                        const isSubItemActive =
                          location.pathname === subItem.path;
                        return (
                          <li key={subIndex}>
                            <Link
                              to={subItem.path}
                              className={`sidebar-subitem ${
                                isSubItemActive ? "active" : ""
                              }`}
                            >
                              <div className="submenu-content" style={{ display: "flex",marginRight:'40px', alignItems: "center", justifyContent: "space-between", width: "100%" }}>
                                <div style={{ display: "flex", alignItems: "center" }}>
                                  {subItem.icon && (
                                    <span className="sidebar-subicon">
                                      {subItem.icon}
                                    </span>
                                  )}
                                  <span className="sub-sidebar-text">
                                    {subItem.label}
                                  </span>
                                </div>
                                {subItem.isNew && (
                                  <span 
                                    className="new-badge"
                                    style={{
                                      backgroundColor: "#ff4757",
                                      color: "#fff",
                                      fontSize: "8px",
                                      fontWeight: "600",
                                      padding: "1px 4px",
                                      borderRadius: "8px",
                                      textTransform: "uppercase",
                                      letterSpacing: "0.3px",
                                      animation: "pulse 2s infinite",
                                      flexShrink: 0,
                                      
                                    }}
                                  >
                                    NEW
                                  </span>
                                )}
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </React.Fragment>
        ))}
      </ul>

      <div
        className="profile-section"
        style={{ display: isVisible ? "block" : "none" }}
      >
        <p>10 Days Left to access set up for your new plan.</p>
        <button onClick={() => navigate("/pricingplan")}>Upgrade to Pro</button>
      </div>

      <style>{`
        @keyframes pulse {
          0% {
            box-shadow: 0 0 0 0 rgba(255, 71, 87, 0.7);
          }
          70% {
            box-shadow: 0 0 0 10px rgba(255, 71, 87, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(255, 71, 87, 0);
          }
        }
      `}</style>
    </div>
  );
};

export default UserSidebar;