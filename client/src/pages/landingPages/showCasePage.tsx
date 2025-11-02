import React, { useState } from "react";
import {
  Clock,
  Bot,
  Menu,
  X,
} from "lucide-react";
import S_05 from "../../assets/image/showCasePage/S_08.png";
import S_06 from "../../assets/image/showCasePage/S_09.png";
import LandingPageImage from "../../assets/image/showCasePage/landing-page.png";
// import AISEOBanner from "../../components/shocasePage/bannder.js";
// Types
interface Service {
  id: number;
  title: string;
  description: string;
  price: string;
  features: string[];
  status: "active" | "coming-soon";
  image: string;
  color: string;
  demoUrl: string;
}



const LandingPage: React.FC = () => {
  const [activeCard, setActiveCard] = useState<number | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);


  const aiThemes: Service[] = [
    {
      id: 1,
      title: "NexAI - Classic (Admin Dashboard)",
      description:
        "Generate high-quality, blog posts, articles, social media content, and marketing copy using advanced AI models",
      price: "$49/month",
      features: [
        "Multi-language Support",
        "SEO Optimized Content",
        "Bulk Generation",
        "Custom Templates",
      ],
      status: "active",
      image: S_05,
      color: "purple-gradient",
      demoUrl: "#ai-content-demo",
    },
    {
      id: 2,
      title: "NexAI - Classic (User Dashboard)",
      description:
        "Intelligent chatbot that reads data from Google Docs and provides contextual responses to your customers",
      price: "$79/month",
      features: [
        "Google Docs Integration",
        "Real-time Data Sync",
        "Custom Branding",
        "Analytics Dashboard",
      ],
      status: "active",
      image: S_06,
      color: "blue-gradient",
      demoUrl: "#chat-widget-demo",
    },
    {
      id: 3,
      title: "Bulk Email Automation",
      description:
        "Send personalized bulk emails with MCP integration, reading contacts from Google Sheets with scheduling",
      price: "$99/month",
      features: [
        "Google Excel Integration",
        "Email Scheduling / Real Time Sending",
        "Personalization",
        "Automated Delivery",
        "Delivery Analytics",
      ],
      status: "active",
      image:
        "https://images.unsplash.com/photo-1596526131083-e8c633c948d2?w=400&h=300&fit=crop",
      color: "green-gradient",
      demoUrl: "#email-automation-demo",
    },

    {
      id: 5,
      title: "WhatsApp Business Bot",
      description:
        "Automated WhatsApp messaging with MCP protocols for customer engagement and support",
      price: "$129/month",
      features: [
        "Get User Info from Google Excel",
        "AI generate with individual name with greeting",
        "Real time send / scheduling",
        "Auto Delivery",
        "History Management",
        "Contact Management",
      ],
      status: "coming-soon",
      image:
        "https://images.unsplash.com/photo-1611606063065-ee7946f0787a?w=400&h=300&fit=crop",
      color: "orange-gradient",
      demoUrl: "#whatsapp-bot-demo",
    },
  ];

  const handleCardClick = (service: Service): void => {
    if (service.status === "active") {
      window.open(service.demoUrl, "_blank");
    }
  };



  return (
    <div className="landing-page">
      <style>{`
        .landing-page {
          min-height: 100vh;
          background: #ffffff;
          color: #1a202c;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          line-height: 1.6;
        }

        /* Navigation Styles */
        .navbar {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 50;
          background: rgba(0, 0, 0, 1);
          transition: all 0.3s ease;
        }

        .navbar-container {
          width: 100%;
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 1rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 4rem;
        }

        .navbar-logo {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          font-size: 1.5rem;
          font-weight: 800;
          color: #2d3748;
          text-decoration: none;
        }

        .logo-icon {
          width: 2.5rem;
          height: 2.5rem;
          background: linear-gradient(135deg, #163a69ff 0%, #5d00bbff 100%);
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 14px 0 rgba(102, 126, 234, 0.39);
        }

        .navbar-menu {
          display: none;
          align-items: center;
          gap: 2.5rem;
        }

        @media (min-width: 768px) {
          .navbar-menu {
            display: flex;
          }
        }

        .navbar-link {
          color: #d3d3d4ff;
          text-decoration: none;
          padding: 0.5rem 0;
          font-weight: 600;
          font-size: 0.9rem;
          transition: color 0.3s ease;
          position: relative;
          letter-spacing: 0.5px;
        }

        .navbar-link:hover {
          color: #667eea;
        }

        .navbar-cta {
          display: none;
          align-items: center;
          gap: 1rem;
        }

        @media (min-width: 768px) {
          .navbar-cta {
            display: flex;
          }
        }

        .demo-btn {
          background: #f7fafc;
          border: 1px solid #e2e8f0;
          color: #4a5568;
          padding: 0.5rem 1rem;
          border-radius: 50px;
          text-decoration: none;
          font-size: 0.875rem;
          font-weight: 600;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .demo-btn:hover {
          background: #edf2f7;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .demo-badge {
          background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
          color: #38a169  ;
          padding: 0.5rem 0.5rem;
          border-radius: 20px;
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        
        .mobile-menu-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 2rem;
          height: 2rem;
          background: transparent;
          border: none;
          color: #4a5568;
          cursor: pointer;
        }

        @media (min-width: 768px) {
          .mobile-menu-btn {
            display: none;
          }
        }

        .mobile-menu {
          position: fixed;
          top: 4rem;
          left: 0;
          right: 0;
          background: rgba(255, 255, 255, 0.98);
          backdrop-filter: blur(20px);
          border-bottom: 1px solid #e2e8f0;
          padding: 1rem;
          transform: translateY(-100%);
          opacity: 0;
          transition: all 0.3s ease;
          pointer-events: none;
          box-shadow: 0 10px 25px -3px rgba(0, 0, 0, 0.1);
        }

        .mobile-menu.open {
          transform: translateY(0);
          opacity: 1;
          pointer-events: auto;
        }

        .mobile-menu-links {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          margin-bottom: 1.5rem;
        }

        .mobile-menu-link {
          color: #4a5568;
          text-decoration: none;
          padding: 0.75rem 0;
          font-weight: 600;
          border-bottom: 1px solid #e2e8f0;
        }

        .mobile-menu-cta {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 1rem;
        }

.services-section{
padding-top:7rem

}

        .narket-landing-section-header {
          text-align: center;
          margin-bottom: 4rem;
        }

        .section-title {
          font-size: clamp(2.5rem, 5vw, 3.5rem);
          font-weight: 800;
          margin-bottom: 1.5rem;
          color: #2d3748;
          max-width: 45rem;
         margin: 0 auto;
        }

        .gradient-text {
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%);
          background-clip: text;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .section-subtitle {
          font-size: 1.25rem;
          color: #718096;
          max-width: 42rem;
          margin: 0 auto;
        }

        .services-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(500px, 1fr));
          gap: 5rem;
          max-width: 96rem;
          margin: 0 auto;
        }

        @media (max-width: 768px) {
          .services-grid {
            grid-template-columns: 1fr;
          }
        }

        .service-card {
          position: relative;
          background: #eeee;
          border-radius:5px;
          overflow: hidden;
          border: 1px solid #e2e8f0;
          height: 100%;
          cursor: pointer;
          transition: all 0.4s ease;
          // box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
       
        }

        .service-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }

        .service-card.active {
          transform: scale(1.02) translateY(-8px);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
        }

        .service-card-gradient {
          position: absolute;
          inset: 0;
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .service-card:hover .service-card-gradient {
          opacity: 0.05;
        }

        .service-card-gradient.purple-gradient {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }

        .service-card-gradient.blue-gradient {
          background: linear-gradient(135deg, #4299e1 0%, #3182ce 100%);
        }

        .service-card-gradient.green-gradient {
          background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
        }

        .service-card-gradient.orange-gradient {
          background: linear-gradient(135deg, #ed8936 0%, #dd6b20 100%);
        }
.service-card h2 {
  text-align: center; 
  font-size:28px;
  font-wight:700;
  padding-top:20px;
  padding-bottom:20px;
}

        .themes-image {
          position: relative;
          height: 25rem;
          overflow: hidden;
        }

        .themes-image img {
          width: 100%;
          height: 100%;
          transition: transform 0.5s ease;
        }

        .service-card:hover .themes-image img {
          transform: scale(1.1);
        }

        .themes-image::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, rgba(0, 0, 0, 0.3) 0%, transparent 100%);
        }

        .demo-badge-overlay {
          position: absolute;
          top: 1rem;
          left: 1rem;
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          color: #2d3748;
          padding: 0.5rem 1rem;
          border-radius: 25px;
          font-size: 0.875rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          transition: all 0.3s ease;
          opacity: 0;
          transform: translateY(8px);
          z-index: 10;
        }

        .service-card.active .demo-badge-overlay {
          opacity: 1;
          transform: translateY(0);
        }

        .demo-badge-overlay:hover {
          background: white;
          transform: scale(1.05);
        }

        .demo-dot {
          width: 0.75rem;
          height: 0.75rem;
          background: #48bb78;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }

        .coming-soon-badge {
          position: absolute;
          top: 1rem;
          right: 1rem;
          background: linear-gradient(135deg, #ed8936 0%, #dd6b20 100%);
          color: white;
          padding: 0.5rem 0.75rem;
          border-radius: 25px;
          font-size: 0.875rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 0.25rem;
          z-index: 10;
        }

        .cta-section {
          padding: 6rem 0;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          text-align: center;
          color: white;
        }

        .cta-title {
          font-size: clamp(2.5rem, 5vw, 3.5rem);
          font-weight: 800;
          margin-bottom: 1.5rem;
        }

        .cta-subtitle {
          font-size: 1.25rem;
          color: rgba(255, 255, 255, 0.9);
          margin-bottom: 2rem;
          max-width: 32rem;
          margin-left: auto;
          margin-right: auto;
        }

        .cta-buttons {
          display: flex;
          flex-direction: column;
          gap: 1rem;
          align-items: center;
        }

        @media (min-width: 640px) {
          .cta-buttons {
            flex-direction: row;
            justify-content: center;
          }
        }

        .cta-button {
          padding: 1rem 2rem;
          border-radius: 50px;
          font-weight: 700;
          font-size: 1.125rem;
          text-decoration: none;
          transition: all 0.3s ease;
          border: none;
          cursor: pointer;
        }

        .cta-button.primary {
          background: white;
          color: #667eea;
          box-shadow: 0 4px 14px 0 rgba(0, 0, 0, 0.1);
        }

        .cta-button.primary:hover {
          background: #f7fafc;
          transform: scale(1.05);
          box-shadow: 0 7px 25px rgba(0, 0, 0, 0.15);
        }

        .cta-button.secondary {
          border: 2px solid white;
          color: white;
          background: transparent;
        }

        .cta-button.secondary:hover {
          background: white;
          color: #667eea;
          transform: scale(1.05);
        }

        .footer {
          background: #2d3748;
          padding: 4rem 0 2rem;
          color: white;
        }

        .footer-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 2rem;
          margin-bottom: 2rem;
        }

        .footer-section h3 {
          font-size: 1.5rem;
          font-weight: 800;
          margin-bottom: 1rem;
          color: white;
        }

        .footer-section h4 {
          font-size: 1.125rem;
          font-weight: 700;
          margin-bottom: 1rem;
          color: #e2e8f0;
        }

        .footer-section p {
          color: #a0aec0;
          line-height: 1.6;
        }

        .footer-list {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .footer-list li {
          color: #a0aec0;
          margin-bottom: 0.5rem;
          transition: color 0.3s ease;
        }

        .footer-list li:hover {
          color: #e2e8f0;
        }

        .footer-bottom {
          border-top: 1px solid #4a5568;
          margin-top: 2rem;
          padding-top: 2rem;
          text-align: center;
          color: #a0aec0;
        }

        /* Smooth scrolling */
        html {
          scroll-behavior: smooth;
        }
      `}</style>

      {/* Navigation Bar */}
      <nav className="navbar">
        <div className="navbar-container">
          {/* Logo */}
          <a href="#" className="navbar-logo">
            <div className="logo-icon">
              <Bot size={24} className="text-white" />
            </div>
            <span>nexAI</span>
          </a>

          {/* Desktop Menu */}
          <div className="navbar-menu">
            <a href="#home" className="navbar-link">
              HOME
            </a>
            <a href="#services" className="navbar-link">
              AI TOOLS
            </a>
            <a href="#features" className="navbar-link">
              FEATURES
            </a>
            <a href="#themes" className="navbar-link">
              THEMES
            </a>
            <a href="#testimonials" className="navbar-link">
              REVIEWS
            </a>
            <a href="#pricing" className="navbar-link">
              PRICING
            </a>
            <a href="#contact" className="navbar-link">
              CONTACT
            </a>
          </div>

          {/* Desktop CTA */}
          <div className="navbar-cta">
            <a href="/home" className="demo-btn">
              <div className="demo-dot"></div>
              <span>Live Demo</span>
            </a>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="mobile-menu-btn"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile Menu */}
        <div className={`mobile-menu ${isMobileMenuOpen ? "open" : ""}`}>
          <div className="mobile-menu-links">
            <a
              href="#home"
              className="mobile-menu-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              HOME
            </a>
            <a
              href="#services"
              className="mobile-menu-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              AI TOOLS
            </a>
            <a
              href="#features"
              className="mobile-menu-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              FEATURES
            </a>
            <a
              href="#themes"
              className="mobile-menu-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              THEMES
            </a>
            <a
              href="#testimonials"
              className="mobile-menu-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              REVIEWS
            </a>
            <a
              href="#pricing"
              className="mobile-menu-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              PRICING
            </a>
            <a
              href="#contact"
              className="mobile-menu-link"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              CONTACT
            </a>
          </div>
          <div className="mobile-menu-cta">
            <a
              href="#demo"
              className="demo-btn"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              <span className="demo-badge">LIVE</span>
              <span>Demo</span>
            </a>
            <button
              className="home-get-started-btn"
              onClick={() => {
                setIsMobileMenuOpen(false);
                window.open("/signup", "_blank");
              }}
            >
              Get Started
            </button>
          </div>
        </div>
      </nav>
      <div>
         {/* <AISEOBanner /> */}
      </div>

      {/* Services Section */}
      <section className="services-section" id="themes">
        <div className="container">
          <div className="narket-landing-section-header">
            <h2 className="section-title">
              See it in
              <span className="gradient-text"> action.</span>
            </h2>
            <p className="section-subtitle">
              Explore both the landing page and dashboard of your next AI SaaS
              platform. These powerful features are built to enhance your
              experience and come included at no additional cost with your
              purchase
            </p>
          </div>

          <div className="landing-page-section">
            <div className={`landing-page-section-card `}>
              <div className="landing-page-section-themes-image">
                <img src={LandingPageImage} />
                <div className="demo-badge-overlay">
                  <div className="demo-dot"></div>
                  Live Demo
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="services-section" id="themes">
        <div className="container">
          <div className="narket-landing-section-header">
            <h2 className="section-title">
              Best-in-class designs that help you
              <br></br>
              <span className="gradient-text"> stand out.</span>
            </h2>
            <p className="section-subtitle">
              Change the visual appearance of nexAI with a single click and
              create a seamless alignment with the unique design principles that
              define your brand identity.
            </p>
          </div>

          <div className="services-grid">
            {aiThemes.map((service) => (
              <div
                key={service.id}
                className={`service-card ${
                  activeCard === service.id ? "active" : ""
                }`}
                onMouseEnter={() => setActiveCard(service.id)}
                onMouseLeave={() => setActiveCard(null)}
                onClick={() => handleCardClick(service)}
              >
                {/* Background Gradient */}
                <div className={`service-card-gradient ${service.color}`}></div>

                {/* Image */}
                <div className="themes-image">
                  <img src={service.image} alt={service.title} />

                  {/* Demo Button */}
                  <div className="demo-badge-overlay">
                    <div className="demo-dot"></div>
                    Live Demo
                  </div>
                </div>

                {/* Coming Soon Badge */}
                {service.status === "coming-soon" && (
                  <div className="coming-soon-badge">
                    <Clock size={14} />
                    Coming Soon
                  </div>
                )}
                <h2>{service.title}</h2>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section" id="pricing">
        <div className="container">
          <h2 className="cta-title">
            Ready to Transform Your Business with AI?
          </h2>
          <p className="cta-subtitle">
            Join 100+ businesses already using our AI-powered MCP solutions to
            automate and scale
          </p>
          <div className="cta-buttons">
            <button className="cta-button primary">Start Free Trial</button>
            <button className="cta-button secondary">Schedule AI Demo</button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer" id="contact">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-section">
              <h3>AI Solutions Hub</h3>
              <p>
                Empowering businesses with next-generation AI tools and MCP
                integration for seamless automation and growth.
              </p>
            </div>
            <div className="footer-section">
              <h4>AI Services</h4>
              <ul className="footer-list">
                <li>Content Generation</li>
                <li>Smart Chat Widget</li>
                <li>Email Automation</li>
                <li>WhatsApp Bot</li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Support</h4>
              <ul className="footer-list">
                <li>24/7 AI Support</li>
                <li>API Documentation</li>
                <li>Live Chat</li>
                <li>Video Tutorials</li>
              </ul>
            </div>
            <div className="footer-section">
              <h4>Contact</h4>
              <ul className="footer-list">
                <li>ai@solutions.com</li>
                <li>+880 1XXX-XXXXXX</li>
                <li>Dhaka, Bangladesh</li>
                <li>24/7 Available</li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <p>
              &copy; 2025 AI Solutions Hub. All rights reserved. | Powered by
              MCP Protocol
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
