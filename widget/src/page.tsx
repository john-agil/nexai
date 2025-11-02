import React, { useEffect, useState } from "react";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { FiMessageCircle } from "react-icons/fi";
import { IoClose } from "react-icons/io5";
import { LuSend } from "react-icons/lu";
import { LuBotMessageSquare } from "react-icons/lu";
import { RiUser3Line } from "react-icons/ri";
import axiosInstance from "./utils/Url";
import { apiConfig } from "./utils/apiConfig";

const SESSION_EXPIRY_DAYS = 345;

interface MCPResult {
  content?: Array<{
    text?: string;
    [key: string]: any;
  }>;
}

interface ThemeColors {
  headerBgColor: string;
  headerText: string;
  headerTextColor: string;
  bodyBgColor: string;
  footerBgColor: string;
  footerTextColor: string;
  userMessageBg: string;
  botMessageBg: string;
  userMessageText: string;
  botMessageText: string;
  inputBgColor: string;
  buttonBgColor: string;
  buttonTextColor: string;
  customLogo?: string;
  chatLauncherIcon?: string;
  chatLauncherIconBg: string;
  poweredByText?: string;
}

const setCookie = (name: string, value: string, days: number): void => {
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
};

const getCookie = (name: string): string | null => {
  const nameEQ = name + "=";
  const ca = document.cookie.split(";");
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === " ") c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
};

const deleteCookie = (name: string): void => {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
};


const saveToSession = (key: string, data: any): void => {
  const sessionData = {
    data: data,
    timestamp: new Date().getTime(),
    expiryDays: SESSION_EXPIRY_DAYS,
  };
  sessionStorage.setItem(key, JSON.stringify(sessionData));
};

const getFromSession = (key: string): any => {
  const sessionData = sessionStorage.getItem(key);
  if (!sessionData) return null;

  try {
    const parsed = JSON.parse(sessionData);
    const now = new Date().getTime();
    const expiryTime =
      parsed.timestamp + parsed.expiryDays * 24 * 60 * 60 * 1000;

    if (now > expiryTime) {
      sessionStorage.removeItem(key);
      return null;
    }

    return parsed.data;
  } catch (error) {
    sessionStorage.removeItem(key);
    return null;
  }
};

// Get or create user ID
const getUserId = (): string => {
  let userId = getCookie("chatbot_user_id");
  if (!userId) {
    userId =
      "user_" + Math.random().toString(36).substr(2, 9) + "_" + Date.now();
    setCookie("chatbot_user_id", userId, SESSION_EXPIRY_DAYS);
  }
  return userId;
};


const detectParentDomain = (): Promise<string> => {
  return new Promise((resolve) => {
 
    const isInIframe = window.self !== window.top;
    
    if (!isInIframe) {
   
      resolve(window.location.hostname);
      return;
    }


    try {
      const parentDomain = window.parent.location.hostname;
   
      resolve(parentDomain);
      return;
    } catch (error) {
      console.log("Method 1 - Direct access blocked (cross-origin)");
    }


    if (document.referrer) {
      try {
        const referrerUrl = new URL(document.referrer);
        const referrerDomain = referrerUrl.hostname;
        console.log("Method 2 - Document referrer:", referrerDomain);
        resolve(referrerDomain);
        return;
      } catch (error) {
        console.log("Method 2 - Invalid referrer URL");
      }
    }

    let messageHandled = false;
    const timeout = setTimeout(() => {
      if (!messageHandled) {
       
        messageHandled = true;
       
        resolve(window.location.hostname);
      }
    }, 3000);

    const messageHandler = (event: MessageEvent) => {
      if (messageHandled) return;
      
      if (event.data && event.data.type === 'PARENT_DOMAIN_RESPONSE') {
        messageHandled = true;
        clearTimeout(timeout);
        window.removeEventListener('message', messageHandler);
        const parentDomain = event.data.domain || window.location.hostname;
        console.log("Method 3 - PostMessage successful:", parentDomain);
        resolve(parentDomain);
      }
    };

    window.addEventListener('message', messageHandler);
    
  
    try {
      window.parent.postMessage({
        type: 'GET_PARENT_DOMAIN',
        source: 'chatbot-widget'
      }, '*');

    } catch (error) {
      console.log("Method 3 - PostMessage failed:", error);
      clearTimeout(timeout);
      messageHandled = true;
      resolve(window.location.hostname);
    }
  });
};

// Types
interface Message {
  id: number;
  text: string;
  isUser: boolean;
  timestamp: Date;
  shouldAnimate?: boolean;
}

interface ConnectionStatusProps {
  isConnected: boolean;
  themeColors: ThemeColors;
}

interface AnimatedMessageProps {
  text: string;
  isUser: boolean;
  shouldAnimate?: boolean;
  onComplete?: () => void;
  themeColors: ThemeColors;
}

interface TypingIndicatorProps {
  themeColors: ThemeColors;
}


const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  isConnected,
  themeColors,
}) => (
  <div className="connection-status">
    <div
      className={`connection-dot ${isConnected ? "connected" : "disconnected"}`}
      style={{
        backgroundColor: isConnected ? "#10B981" : "#EF4444",
      }}
    ></div>
    <span
      className="connection-text"
      style={{ color: themeColors.headerTextColor }}
    >
      {isConnected ? "Online" : "Offline"}
    </span>
  </div>
);

const TypingIndicator: React.FC<TypingIndicatorProps> = ({ themeColors }) => (
  <div className="typing-indicator">
    {themeColors.customLogo ? (
      <img
        src={themeColors.customLogo}
        alt="Bot"
        className="typing-bot-icon"
        style={{
          width: "24px",
          height: "24px",
          objectFit: "contain",
        }}
      />
    ) : (
      <LuBotMessageSquare
        className="typing-bot-icon"
        style={{ color: themeColors.botMessageText }}
      />
    )}
    <div className="typing-dots">
      <div
        className="typing-dot typing-dot-1"
        style={{ backgroundColor: themeColors.botMessageText }}
      ></div>
      <div
        className="typing-dot typing-dot-2"
        style={{ backgroundColor: themeColors.botMessageText }}
      ></div>
      <div
        className="typing-dot typing-dot-3"
        style={{ backgroundColor: themeColors.botMessageText }}
      ></div>
    </div>
  </div>
);

const AnimatedMessage: React.FC<AnimatedMessageProps> = ({
  text,
  isUser,
  shouldAnimate,
  onComplete,
  themeColors,
}) => {
  const [displayText, setDisplayText] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (isUser || !shouldAnimate) {
      setDisplayText(text);
      onComplete && onComplete();
      return;
    }

    if (currentIndex < text.length) {
      const timer = setTimeout(() => {
        setDisplayText((prev) => prev + text[currentIndex]);
        setCurrentIndex((prev) => prev + 1);
      }, 20);
      return () => clearTimeout(timer);
    } else {
      onComplete && onComplete();
    }
  }, [currentIndex, text, isUser, shouldAnimate, onComplete]);

  return (
    <div
      className={`message-container ${isUser ? "user-message" : "bot-message"}`}
    >
      <div
        className={`message-wrapper ${isUser ? "user-wrapper" : "bot-wrapper"}`}
      >
        <div className={`avatar ${isUser ? "user-avatar" : "bot-avatar"}`}>
          {isUser ? (
            <RiUser3Line
              className="avatar-icon"
              style={{ color: themeColors.userMessageText }}
            />
          ) : themeColors.customLogo ? (
            <img
              src={themeColors.customLogo}
              alt="Bot"
              className="avatar-icon"
              style={{
                width: "24px",
                height: "24px",
                objectFit: "contain",
              }}
            />
          ) : (
            <LuBotMessageSquare
              className="avatar-icon"
              style={{ color: themeColors.botMessageText }}
            />
          )}
        </div>
        <div
          className={`message-bubble ${isUser ? "user-bubble" : "bot-bubble"}`}
          style={{
            backgroundColor: isUser
              ? themeColors.userMessageBg
              : themeColors.botMessageBg,
            color: isUser
              ? themeColors.userMessageText
              : themeColors.botMessageText,
          }}
        >
          {displayText}
          {!isUser && shouldAnimate && currentIndex < text.length && (
            <span
              className="typing-cursor"
              style={{ color: themeColors.botMessageText }}
            >
              |
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

const ChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [client, setClient] = useState<Client | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState<string>("");
  const [isWaitingForResponse, setIsWaitingForResponse] = useState<boolean>(false);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [parentDomain, setParentDomain] = useState<string>("");
  const [domainDetected, setDomainDetected] = useState<boolean>(false);
  
  // Theme state
  const MCP_SERVER_URL = `${apiConfig.mcpApi}/mcpWidget`;
  const [themeColors, setThemeColors] = useState<ThemeColors>({
    headerBgColor: "#4F46E5",
    headerTextColor: "#FFFFFF",
    headerText: "Chat Assistant",
    bodyBgColor: "#F9FAFB",
    footerBgColor: "#374151",
    footerTextColor: "#D1D5DB",
    userMessageBg: "#3B82F6",
    botMessageBg: "#E5E7EB",
    userMessageText: "#FFFFFF",
    botMessageText: "#000000",
    inputBgColor: "#FFFFFF",
    buttonBgColor: "#10B981",
    buttonTextColor: "#FFFFFF",
    poweredByText: "Powered by SmartAI",
    chatLauncherIconBg: "#3B82F6",
  });

  const [isThemeLoading, setIsThemeLoading] = useState<boolean>(true);

  const userId = getUserId();


  useEffect(() => {
    const initializeDomain = async () => {
      try {
   
        const detectedDomain = await detectParentDomain();
        
    
        setParentDomain(detectedDomain);
        setDomainDetected(true);
        
    
        sessionStorage.setItem('detected_parent_domain', detectedDomain);
        
      } catch (error) {
        console.error("Error detecting parent domain:", error);

        setParentDomain(window.location.hostname);
        setDomainDetected(true);
      }
    };

    initializeDomain();
  }, []);

  // Listen for theme update messages from parent
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'UPDATE_THEME') {
        console.log("Theme update request received from parent");
        fetchThemeColors();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [parentDomain]);

  // Fetch theme colors from database using detected parent domain
  const fetchThemeColors = async (): Promise<void> => {
    if (!parentDomain || !domainDetected) {
      console.log("Domain not detected yet, skipping theme fetch");
      return;
    }

    try {
      setIsThemeLoading(true);
 

      const response = await axiosInstance.get(
        `/get-Global-Widget-User-Theme/${parentDomain}`
      );

      if (response.status === 200) {
        const data = response.data;
    
        
        if (data.success && data.data) {
          const colors = data.data;
          setThemeColors({
            headerBgColor: colors.headerColor || "#4F46E5",
            headerTextColor: colors.headerTextColor || "#FFFFFF",
            headerText: colors.headerText || "Chat Assistant",
            bodyBgColor: colors.bodyColor || "#F9FAFB",
            footerBgColor: colors.footerColor || "#374151",
            footerTextColor: colors.footerTextColor || "#D1D5DB",
            userMessageBg: colors.userMessageBg || "#3B82F6",
            botMessageBg: colors.botMessageBg || "#E5E7EB",
            userMessageText: colors.userMessageText || "#FFFFFF",
            botMessageText: colors.botMessageText || "#000000",
            inputBgColor: colors.inputBgColor || "#FFFFFF",
            buttonBgColor: colors.buttonBgColor || "#10B981",
            buttonTextColor: colors.buttonTextColor || "#FFFFFF",
            customLogo: colors.customLogo || "",
            chatLauncherIcon: colors.chatLauncherIcon || "",
            chatLauncherIconBg: colors.chatLauncherIconBg || "#3B82F6",
            poweredByText: colors.poweredByText || "Powered by SmartAI",
          });
        } else {
          console.log("No theme data found for domain:", parentDomain);
        }
      } else {
        console.log("Theme API returned non-200 status:", response.status);
      }
    } catch (error) {
      console.error("Failed to fetch theme colors for domain:", parentDomain, error);
 
    } finally {
      setIsThemeLoading(false);
    }
  };

  useEffect(() => {
    if (domainDetected && parentDomain) {
      fetchThemeColors();
    }
  }, [domainDetected, parentDomain]);

  useEffect(() => {
    if (domainDetected) {
      connectToServer();
      loadChatHistory();
    }
  }, [domainDetected, parentDomain]);

  const connectToServer = async (): Promise<void> => {
    try {
      const mcpClient = new Client({
        name: "chatbot-widget",
        version: "1.0.0",
      });

      const transport = new StreamableHTTPClientTransport(
        new URL(MCP_SERVER_URL)
      );
      await mcpClient.connect(transport);

      setClient(mcpClient);
      setIsConnected(true);
      console.log("Connected to MCP server successfully");
    } catch (err) {
      console.error("Failed to connect to MCP server:", err);
      setIsConnected(false);
    }
  };

  const loadChatHistory = (): void => {
    if (!parentDomain) return;
    
    const sessionKey = `chat_history_${userId}_${parentDomain}`;
    const sessionMessages = getFromSession(sessionKey);

    if (sessionMessages && Array.isArray(sessionMessages)) {
      const formattedMessages: Message[] = sessionMessages.map((msg: any) => ({
        id: msg.id || Date.now() + Math.random(),
        text: msg.text,
        isUser: msg.isUser,
        timestamp: new Date(msg.timestamp),
        shouldAnimate: false, 
      }));
      setMessages(formattedMessages);
      console.log("Chat history loaded for domain:", parentDomain);
    }
  };

  const saveChatHistory = (newMessages: Message[]): void => {
    if (!parentDomain) return;
    
    const sessionKey = `chat_history_${userId}_${parentDomain}`;
    const messagesToSave = newMessages.map((msg) => ({
      id: msg.id,
      text: msg.text,
      isUser: msg.isUser,
      timestamp: msg.timestamp,
    }));
    saveToSession(sessionKey, messagesToSave);
  };

  const sendMessage = async (): Promise<void> => {
    if (!client || !newMessage.trim() || isWaitingForResponse || isAnimating || !parentDomain)
      return;

    const userMessage: Message = {
      id: Date.now(),
      text: newMessage.trim(),
      isUser: true,
      timestamp: new Date(),
      shouldAnimate: false,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    saveChatHistory(updatedMessages);
    setNewMessage("");
    setIsWaitingForResponse(true);
    setIsAnimating(true);

    try {
      console.log("Sending message with domain:", parentDomain);
      const result = await client.callTool({
        name: "send_message",
        arguments: {
          message: userMessage.text,
          userId,
          domainName: parentDomain,
        },
      });

      setIsWaitingForResponse(false);

      if ((result as MCPResult)?.content?.[0]?.text) {
        const data = JSON.parse((result as MCPResult).content![0].text!);
        if (data.success && data.response) {
          const botMessage: Message = {
            id: Date.now() + 1,
            text: data.response,
            isUser: false,
            timestamp: new Date(),
            shouldAnimate: true,
          };
          const finalMessages = [...updatedMessages, botMessage];
          setMessages(finalMessages);
          saveChatHistory(finalMessages);
        }
      }
    } catch (err) {
      console.error("Error sending message:", err);
      setIsWaitingForResponse(false);
      const errorMessage: Message = {
        id: Date.now() + 1,
        text: "Sorry, I'm having trouble connecting. Please try again.",
        isUser: false,
        timestamp: new Date(),
        shouldAnimate: true,
      };
      const finalMessages = [...updatedMessages, errorMessage];
      setMessages(finalMessages);
      saveChatHistory(finalMessages);
    }
  };

  const clearChatHistory = (): void => {
    if (!parentDomain) return;
    
    const sessionKey = `chat_history_${userId}_${parentDomain}`;
    sessionStorage.removeItem(sessionKey);
    setMessages([]);
  };

  const deleteUserSession = (): void => {
 
    deleteCookie("chatbot_user_id");
   
    if (parentDomain) {
      const sessionKey = `chat_history_${userId}_${parentDomain}`;
      sessionStorage.removeItem(sessionKey);
    }

    setMessages([]);

    window.location.reload();
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleAnimationComplete = (): void => {
    setIsAnimating(false);
  };


  const getDynamicStyles = (): React.CSSProperties =>
    ({
      "--header-bg-color": themeColors.headerBgColor,
      "--header-text-color": themeColors.headerTextColor,
      "--body-bg-color": themeColors.bodyBgColor,
      "--footer-bg-color": themeColors.footerBgColor,
      "--footer-text-color": themeColors.footerTextColor,
      "--user-message-bg": themeColors.userMessageBg,
      "--bot-message-bg": themeColors.botMessageBg,
      "--user-message-text": themeColors.userMessageText,
      "--bot-message-text": themeColors.botMessageText,
      "--input-bg-color": themeColors.inputBgColor,
      "--chat-launcher-icon": themeColors.chatLauncherIconBg,
      "--button-bg-color": themeColors.buttonBgColor,
      "--button-text-color": themeColors.buttonTextColor,
    } as React.CSSProperties);

  // Show loading state while detecting domain or loading theme
  if (!domainDetected || isThemeLoading) {
    return (
      <div className="chatbot-widget-container">
        <div className="chat-widget">
          <div
            className="loading-theme"
            style={{ padding: "20px", textAlign: "center" }}
          >
            {!domainDetected ? "Detecting domain..." : "Loading theme..."}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="chatbot-widget-container" style={getDynamicStyles()}>
      {/* Chat Widget */}
      {isOpen && (
        <div className="chat-widget">
          {/* Header */}
          <div
            className="chat-header"
            style={{
              backgroundColor: themeColors.headerBgColor,
              color: themeColors.headerTextColor,
            }}
          >
            <div className="header-left">
              {themeColors.customLogo ? (
                <img
                  src={themeColors.customLogo}
                  alt="Bot"
                  className="header-bot-icon"
                  style={{
                    width: "24px",
                    height: "24px",
                    objectFit: "contain",
                  }}
                />
              ) : (
                <LuBotMessageSquare
                  className="header-bot-icon"
                  style={{ color: themeColors.headerTextColor }}
                />
              )}
              <div>
                <h3
                  className="header-title"
                  style={{ color: themeColors.headerTextColor }}
                >
                  {themeColors.headerText}
                </h3>
                <ConnectionStatus
                  isConnected={isConnected}
                  themeColors={themeColors}
                />
              </div>
            </div>
            <div className="header-right">
            
              <button
                onClick={clearChatHistory}
                className="header-button clear-button"
                title="Clear Chat History"
                style={{
                  backgroundColor: themeColors.buttonBgColor,
                  color: themeColors.buttonTextColor,
                }}
              >
                Clear
              </button>
          
              <button
                onClick={deleteUserSession}
                className="header-button reset-button"
                title="Delete Session & Reload"
                style={{
                  backgroundColor: themeColors.buttonBgColor,
                  color: themeColors.buttonTextColor,
                }}
              >
                Reset
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="header-button close-button"
                style={{ color: themeColors.headerTextColor }}
              >
                <IoClose className="close-icon" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            className="messages-container"
            style={{ backgroundColor: themeColors.bodyBgColor }}
          >
            {messages.length === 0 && (
              <div className="empty-state">
                {themeColors.customLogo ? (
                  <img
                    src={themeColors.customLogo}
                    alt="Bot"
                    className="empty-bot-icon"
                    style={{
                      width: "48px",
                      height: "48px",
                      objectFit: "contain",
                    }}
                  />
                ) : (
                  <LuBotMessageSquare
                    className="empty-bot-icon"
                    style={{ color: themeColors.botMessageText }}
                  />
                )}
                <p style={{ color: themeColors.botMessageText }}>
                  Hello! How can I help you today?
                </p>
                <p
                  className="user-id-text"
                  style={{ color: themeColors.footerTextColor }}
                >
                  User ID: {userId} | Domain: {parentDomain}
                </p>
              </div>
            )}

            {messages.map((msg, index) => (
              <AnimatedMessage
                key={msg.id}
                text={msg.text}
                isUser={msg.isUser}
                shouldAnimate={msg.shouldAnimate}
                themeColors={themeColors}
                onComplete={
                  index === messages.length - 1
                    ? handleAnimationComplete
                    : undefined
                }
              />
            ))}

            {isWaitingForResponse && (
              <TypingIndicator themeColors={themeColors} />
            )}
          </div>

          {/* Input */}
          <div
            className="input-container"
            style={{ backgroundColor: themeColors.inputBgColor }}
          >
            <div className="input-wrapper">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                className="message-input"
                style={{
                  backgroundColor: themeColors.inputBgColor,
                  color: themeColors.botMessageText,
                }}
                disabled={!isConnected || isWaitingForResponse || isAnimating}
              />
              <button
                onClick={sendMessage}
                disabled={
                  !isConnected ||
                  !newMessage.trim() ||
                  isWaitingForResponse ||
                  isAnimating
                }
                className="send-button"
                style={{
                  backgroundColor: themeColors.buttonBgColor,
                  color: themeColors.buttonTextColor,
                }}
              >
                <LuSend className="send-icon" />
              </button>
            </div>
          </div>

          {/* Footer */}
          <div
            className="global-widget-chat-footer"
            style={{
              backgroundColor: themeColors.footerBgColor,
              color: themeColors.footerTextColor,
            }}
          >
            <p style={{ color: themeColors.footerTextColor }}>
              {themeColors.poweredByText}
            </p>
          </div>
        </div>
      )}

      {/* Chat Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="chat-toggle-button"
        style={{ backgroundColor: themeColors.chatLauncherIconBg }}
      >
        {isOpen ? (
          <IoClose
            className="toggle-icon"
            style={{ color: themeColors.buttonTextColor }}
          />
        ) : themeColors.chatLauncherIcon ? (
          <img
            src={themeColors.chatLauncherIcon}
            alt="Chat"
            className="toggle-icon"
            style={{
              width: "24px",
              height: "24px",
              objectFit: "contain",
            }}
          />
        ) : (
          <FiMessageCircle
            className="toggle-icon"
            style={{ color: themeColors.buttonTextColor }}
          />
        )}
      </button>
    </div>
  );
};

export default ChatbotWidget;