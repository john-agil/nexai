import React, { useState, useEffect } from "react";
import adminImage from "../../assets/image/admin/allImage";
import CustomTextEditor from "../../components/userTextEditor/textEditor";
import ShortLink from "../../common/ShortLinkDashboard";
import CommonTrailBar from "../../common/CommonTrailBar";
import PayChatData from "../../components/userDashboard/dashboardMain/payData";
import { limitStore } from "../../zustand/limitStore";
import { packageStore } from "../../zustand/packageStore";
import { useUserStore } from "../../zustand/userDetailsStore";
import axiosInstance from "../../utils/baseUrl";
import { toast } from "react-toastify";
import { getToken } from "../../utils/Session";
import { Post_language } from "../../DataList/dropdownlist";
import ReactMarkdown from "react-markdown";
import { FiEdit } from "react-icons/fi";
interface FileRow {
  _id: string;
  text: string;
  timestamp: string;
}

const AiVisionPage = () => {
  const token = { headers: { token: getToken() } };
  const userData = useUserStore((state) => state.userData);
  const { packageLimitData } = packageStore();
  const { limitData } = limitStore();
  const [activeTab, setActiveTab] = useState("Results");
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [resultText, setResultText] = useState("");

  const [editMode, setEditMode] = useState(false);
  const [imgToTextData, setImgToTextData] = useState<FileRow[]>([]);

  const fetchImgToTextData = async () => {
    try {
      const res = await axiosInstance.get("/get-img-to-text-data", {
        headers: { ...token.headers },
      });
      const data = res.data?.data || [];
      setImgToTextData(data);
    } catch (error) {
      console.error("Fetching assistant data failed:", error);
      toast.error("Failed to load files.");
    }
  };

  useEffect(() => {
    fetchImgToTextData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!description || !language || !imageFile) {
      toast.error("All fields are required!");
      return;
    }

    const formData = new FormData();
    formData.append("descriptionValue", description);
    formData.append("selectedLanguage", language);
    formData.append("image", imageFile);

    try {
      const res = await axiosInstance.post("/img-to-text", formData, {
        headers: {
          ...token.headers,
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data?.success) {
        setResultText(res.data.messages);

        toast.success("Generated Successfully!");
        fetchImgToTextData();
        setActiveTab("Results");
        setEditMode(false);
      } else {
        toast.error("No result found.");
      }
    } catch (error: any) {
      console.error("API Error:", error);
      toast.error(error?.response?.data?.error || "Failed to submit data");
    }
  };

  const handleFileSelect = (fileId: string) => {
    setSelectedFile(fileId);
    const selected = imgToTextData.find((f) => f._id === fileId);
    setResultText(selected?.text || "");
    setEditMode(false);
    setActiveTab("Results");
  };

  const handleCopyText = () => {
    if (!resultText) return;
    navigator.clipboard.writeText(resultText);
    toast.success("Text copied to clipboard!");
  };

  const isEmpty = (value: any) =>
    value === null ||
    value === undefined ||
    (typeof value === "object" && Object.keys(value).length === 0);

  const stats = {
    totalLimit: packageLimitData?.aiVisionLimit || 0,
    availableLimit: isEmpty(limitData?.apiUseAiVisionLimit)
      ? userData?.apiUseAiVisionLimit || 0
      : limitData?.apiUseAiVisionLimit || 0,
  };

  return (
    <>
      <div className="main-content-common">
        <CommonTrailBar />
        <div className="global-link-limit-section">
          <div className="short-link-text">
            <ShortLink />
          </div>
          <div>
            <PayChatData stats={stats} />
          </div>
        </div>

        <div className="row">
          {/* Left Panel */}
          <div className="col-md-4">
            <div className="left-panel-image">
              <div className="content-wrapper-image-generate">
                <div className="smart-ai-prompt-are">
                  <label>Image Upload</label>
                  <div className="upload-area">
                    <button className="upload-btn" type="button">
                      <img src={adminImage.UploadIcon} alt="upload" />
                    </button>
                    <p className="upload-title">Only Upload Image file here</p>
                    <p className="upload-subtitle">Max Size 100MB</p>
                    <input
                      type="file"
                      accept="image/*"
                      className="file-input"
                      id="image-upload"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && file.size <= 100 * 1024 * 1024) {
                          setImageFile(file);
                        } else {
                          alert("File size exceeds the maximum limit of 100MB");
                        }
                      }}
                    />
                    <label htmlFor="image-upload" className="file-label">
                      Upload Image
                    </label>
                  </div>
                </div>

                <div className="text-to-image-item">
                  <div className="smart-ai-prompt-are">
                    <label>Description</label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                </div>

                <div className="text-to-image-item">
                  <label>Select Language</label>
                  <div className="select-item-data">
                    <div>
                      <img src={adminImage.LanguageIcon} alt="language" />
                    </div>
                    <select
                      className="form-select"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                    >
                      <option value="">Select</option>
                      {Post_language.map((lang, i) => (
                        <option key={i} value={lang.value}>
                          {lang.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="input-container mt-4">
                  <button
                    className="generate-btn btn-image"
                    onClick={handleSubmit}
                  >
                    <span className="btn-icon">✨</span>
                    Generate
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel */}
          <div className="col-sm-12 col-md-8 col-lg-8 col-xl-8">
            <div className="right-panel">
              <div className="tabs-global generate-file-header">
                <div className="tabs-button-section">
                  <div
                    className={`tab-chatbot ${
                      activeTab === "Results" ? "active" : ""
                    }`}
                    onClick={() => setActiveTab("Results")}
                  >
                    Results
                  </div>
                  <div
                    className={`tab-chatbot ${
                      activeTab === "Files" ? "active" : ""
                    }`}
                    onClick={() => setActiveTab("Files")}
                  >
                    History
                  </div>
                </div>

                <div className="button-group-download">
                  <button
                    className="btn download"
                    title="Download as PDF (Coming Soon)"
                    onClick={() =>
                      toast.info("Download feature not implemented yet.")
                    }
                  >
                    <img src={adminImage.PdfLogo} alt="pdf" />
                  </button>
                  <button
                    className="btn copy"
                    onClick={handleCopyText}
                    title="Copy Text"
                  >
                    <img src={adminImage.CopyIcon} alt="copy" />
                  </button>
                </div>
              </div>

              {/* Output Content */}
              {activeTab === "Results" ? (
                <div className="Results-list">
                  <div className="d-flex justify-content-end mb-2">
                    {resultText && (
                      <button
                        className="btn btn-light btn-sm"
                        onClick={() => setEditMode(!editMode)}
                        title={editMode ? "View Mode" : "Edit Text"}
                      >
                        {editMode ? "👁️" : <FiEdit />}
                      </button>
                    )}
                  </div>
                  {resultText ? (
                    editMode ? (
                      <CustomTextEditor
                        value={resultText}
                        onChange={(value: string) => setResultText(value)}
                      />
                    ) : (
                      <div className="chat-style-result-box markdown-output">
                        <ReactMarkdown>{resultText}</ReactMarkdown>
                      </div>
                    )
                  ) : (
                    <p className="text-center text-muted">No data available.</p>
                  )}
                </div>
              ) : (
                <div className="files-list">
                  {imgToTextData.length === 0 ? (
                    <p className="text-center text-muted">No files found.</p>
                  ) : (
                    imgToTextData.map((file) => (
                      <div
                        key={file._id}
                        className={`file-item ${
                          selectedFile === file._id ? "selected" : ""
                        }`}
                        onClick={() => handleFileSelect(file._id)}
                        title="Click to view/edit"
                      >
                        <div className="file-icon">
                          <span>📄</span>
                        </div>
                        <div className="file-content">
                          {file.text.length > 60
                            ? file.text.substring(0, 60) + "..."
                            : file.text}
                        </div>
                        <div className="file-conten">
                          <div style={{ fontSize: "12px", color: "#888" }}>
                            {new Date(file.timestamp)
                              .toLocaleString("en-US", {
                                month: "2-digit",
                                day: "2-digit",
                                year: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                                hour12: true,
                              })
                              .replace(",", "")
                              .replace(/:/, ".")}
                          </div>
                        </div>
                        {selectedFile === file._id && (
                          <div className="file-check-mark">✓</div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AiVisionPage;
