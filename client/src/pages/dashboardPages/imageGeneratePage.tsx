import { useState, useEffect } from "react";
import adminImage from "../../assets/image/admin/allImage";
import ShortLink from "../../common/ShortLinkDashboard";
import CommonTrailBar from "../../common/CommonTrailBar";
import PayChatData from "../../components/userDashboard/dashboardMain/payData";
import { toast } from "react-toastify";
import axiosInstance from "../../utils/baseUrl";
import { useUserStore } from "../../zustand/userDetailsStore";
import { limitStore } from "../../zustand/limitStore";
import { packageStore } from "../../zustand/packageStore";
import { getToken } from "../../utils/Session";
import {
  Image_quality,
  Image_mood_style,
  Image_size_Options,
  Image_lighting_style,
  Image_art_style,
} from "../../DataList/dropdownlist";
import { apiConfig } from "../../utils/apiConfig";
import "../../assets/css/textToImage.css";

type ImageItem = {
  _id: string;
  email: string;
  imagePrompt: string;
  imageSize: string;
  timestamp: string;
  url: string;
  imgsQuality?: string;
  imageStyle?: string;
  imageMode?: string;
  lightningStyle?: string;
};

const LOCALSTORAGE_KEY = "text_to_image_list";

const CreateImagePage = () => {
  const token = { headers: { token: getToken() } };
  const userData = useUserStore((state) => state.userData);
  const { packageLimitData } = packageStore();
  const { limitData } = limitStore();
  const [numberOfImages, setNumberOfImages] = useState(4);
  const [imagePrompt, setImagePrompt] = useState("");
  const [lightningStyle, setLightningStyle] = useState("");
  const [imgsQuality, setImageQuality] = useState("");
  const [imageSize, setImageSize] = useState("");
  const [imageStyle, setImageStyle] = useState("");
  const [imageMode, setImageMode] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [imageList, setImageList] = useState<ImageItem[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // ✅ Load from LocalStorage on component mount
  useEffect(() => {
    const loadFromLocalStorage = () => {
      try {
        const savedData = localStorage.getItem(LOCALSTORAGE_KEY);
        if (savedData) {
          const parsedData = JSON.parse(savedData);
          setImageList(parsedData);
          console.log("✅ Loaded images from LocalStorage:", parsedData.length);
        }
      } catch (error) {
        console.error("❌ Error loading from LocalStorage:", error);
      }
    };

    loadFromLocalStorage();
  }, []);

  // ✅ Fetch from API and save to LocalStorage
  useEffect(() => {
    const fetchImageList = async () => {
      try {
        const res = await axiosInstance.get("/get-text-to-img-list", {
          headers: {
            ...token.headers,
          },
        });
        const imgsList = res.data.data;

        // Save to LocalStorage
        localStorage.setItem(LOCALSTORAGE_KEY, JSON.stringify(imgsList));
        setImageList(imgsList);
        console.log("✅ Fetched and saved to LocalStorage:", imgsList.length);
      } catch (error) {
        console.error("❌ Fetch failed", error);
      }
    };

    fetchImageList();
  }, []);

  // ✅ Helper: Save to LocalStorage
  const saveToLocalStorage = (data: ImageItem[]) => {
    try {
      localStorage.setItem(LOCALSTORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error("❌ Error saving to LocalStorage:", error);
    }
  };

  const isEmpty = (value: any) => {
    return (
      value === null ||
      value === undefined ||
      (typeof value === "object" && Object.keys(value).length === 0)
    );
  };

  const stats = {
    totalLimit: packageLimitData?.textToImage || 0,
    availableLimit: isEmpty(limitData?.apiUseTextToImage)
      ? userData?.apiUseTextToImage || 0
      : limitData?.apiUseTextToImage || 0,
  };

  const decreaseImageCount = () => {
    if (numberOfImages > 1) {
      setNumberOfImages(numberOfImages - 1);
    }
  };

  const increaseImageCount = () => {
    if (numberOfImages < 9) {
      setNumberOfImages(numberOfImages + 1);
    }
  };

  const handleSubmit = async () => {
    if (
      !imagePrompt ||
      !imgsQuality ||
      !imageSize ||
      !imageStyle ||
      !imageMode
    ) {
      toast.warning("Please fill all the fields.");
      return;
    }

    const payload = {
      imagePrompt,
      imgsQuality,
      imageSize,
      imageStyle,
      imageMode,
      numberOfImages,
      lightningStyle,
    };

    try {
      const res = await axiosInstance.post(
        "/text-to-image-generator",
        payload,
        {
          headers: {
            ...token.headers,
            "Content-Type": "application/json",
          },
        }
      );

      if (res.status === 200) {
        toast.success("generated image successfully!");
      } else {
        toast.error("Failed generated image successfully");
      }

      const refreshRes = await axiosInstance.get("/get-text-to-img-list", {
        headers: {
          ...token.headers,
        },
      });

      const updatedList = refreshRes.data.data;
      setImageList(updatedList);
      saveToLocalStorage(updatedList); // ✅ Save updated list
    } catch (err) {
      toast.error("Failed to generate image. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewImage = (index: number) => {
    setSelectedImageIndex(index);
    setShowModal(true);
  };

  const handleDownloadImage = async (imageUrl: string, fileName: string) => {
    try {
      const response = await fetch(`${apiConfig.imageUrl}/${imageUrl}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName || "generated-image.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success("Image downloaded successfully!");
    } catch (error) {
      toast.error("Failed to download image.");
      console.error(error);
    }
  };

  // ✅ Delete image handler
  const handleDeleteImage = async (imageId: string) => {
    try {
      const updatedList = imageList.filter((img) => img._id !== imageId);
      setImageList(updatedList);
      saveToLocalStorage(updatedList); // ✅ Update LocalStorage

      toast.success("Image deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete image.");
      console.error(error);
    }
  };

  const handleModalClose = () => {
    setShowModal(false);
  };

  const handlePrevImage = () => {
    setSelectedImageIndex((prev) =>
      prev > 0 ? prev - 1 : imageList.length - 1
    );
  };

  const handleNextImage = () => {
    setSelectedImageIndex((prev) =>
      prev < imageList.length - 1 ? prev + 1 : 0
    );
  };

  const selectedImage = imageList[selectedImageIndex];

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
          <div className="col-md-4">
            <div className="left-panel-image">
              <div className="content-wrapper-image-generate">
                <div className="smart-ai-prompt-are">
                  <label>Prompt</label>
                  <textarea
                    value={imagePrompt}
                    onChange={(e) => setImagePrompt(e.target.value)}
                  />
                </div>
                <div className="text-to-image-item">
                  <label>Effect</label>
                  <div className="select-item-data">
                    <div>
                      <img src={adminImage.TextImageIcon01} alt="smart ai" />
                    </div>
                    <select
                      value={imgsQuality}
                      onChange={(e) => setImageQuality(e.target.value)}
                      className="form-select"
                      aria-label="Default select example"
                    >
                      {Image_quality.map((voice, i) => (
                        <option key={i} value={voice.value}>
                          {voice.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="text-to-image-item">
                  <label>Image Size</label>
                  <div className="select-item-data">
                    <div>
                      <img src={adminImage.TextImageIcon04} alt="smart ai" />
                    </div>
                    <select
                      value={imageSize}
                      onChange={(e) => setImageSize(e.target.value)}
                      className="form-select"
                      aria-label="Default select example"
                    >
                      {Image_size_Options.map((voice, i) => (
                        <option key={i} value={voice.value}>
                          {voice.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-to-image-item">
                  <label>Art Style</label>
                  <div className="select-item-data">
                    <div>
                      <img src={adminImage.TextImageIcon03} alt="smart ai" />
                    </div>
                    <select
                      value={imageStyle}
                      onChange={(e) => setImageStyle(e.target.value)}
                      className="form-select"
                      aria-label="Default select example"
                    >
                      {Image_art_style.map((voice, i) => (
                        <option key={i} value={voice.value}>
                          {voice.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-to-image-item">
                  <label>Mode of Creator</label>
                  <div className="select-item-data">
                    <div>
                      <img src={adminImage.TextImageIcon02} alt="smart ai" />
                    </div>
                    <select
                      value={imageMode}
                      onChange={(e) => setImageMode(e.target.value)}
                      className="form-select"
                      aria-label="Default select example"
                    >
                      {Image_mood_style.map((voice, i) => (
                        <option key={i} value={voice.value}>
                          {voice.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="aspect-ratio-selector">
                  <div className="section-left">
                    <label>Image count</label>
                    <div className="image-count-selector">
                      <div>
                        <img src={adminImage.TextImageIcon05} alt="smart ai" />
                      </div>
                      <button
                        className="count-btn decrease"
                        onClick={decreaseImageCount}
                        disabled={numberOfImages <= 1}
                      >
                        <span>−</span>
                      </button>
                      <span className="count-value">{numberOfImages}</span>
                      <button
                        className="count-btn increase"
                        onClick={increaseImageCount}
                        disabled={numberOfImages >= 9}
                      >
                        <span>+</span>
                      </button>
                    </div>
                  </div>

                  <div className="section-right">
                    <label>Lightning Style</label>
                    <div className="select-item-data">
                      <div>
                        <img src={adminImage.TextImageIcon05} alt="smart ai" />
                      </div>
                      <select
                        value={lightningStyle}
                        onChange={(e) => setLightningStyle(e.target.value)}
                        className="form-select"
                        aria-label="Default select example"
                      >
                        {Image_lighting_style.map((voice, i) => (
                          <option key={i} value={voice.value}>
                            {voice.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div className="input-container mt-4">
                  <button
                    className="generate-btn btn-image"
                    onClick={handleSubmit}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      "Generating..."
                    ) : (
                      <>
                        <span className="btn-icon">✨</span>
                        Generate
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-8">
            <div className="text-to-image-result-section">
              <div className="results-header">
                <h3>Results</h3>
              </div>

              <div className="image-results-section">
                {imageList.length === 0 ? (
                  <div className="no-images-message">
                    <p>No images generated yet. Create your first image!</p>
                  </div>
                ) : (
                  <div className="row">
                    {imageList.map((item, index) => (
                      <div key={item._id} className="col-md-6 col-lg-4 mb-4">
                        <div className="text-to-image-card">
                          <div className="image-container">
                            <img
                              src={`${apiConfig.imageUrl}/${item.url}`}
                              className="card-image"
                              alt="Generated Image"
                            />
                            <div className="image-overlay">
                              <div className="action-buttons">
                                <button
                                  className="text-to-img-view-btn view-btn"
                                  onClick={() => handleViewImage(index)}
                                  title="View Image"
                                >
                                  <i className="fas fa-eye"></i>
                                </button>
                                <button
                                  className="text-to-img-view-btn download-btn"
                                  onClick={() =>
                                    handleDownloadImage(
                                      item.url,
                                      `image-${item._id}.png`
                                    )
                                  }
                                  title="Download Image"
                                >
                                  <i className="fas fa-download"></i>
                                </button>
                                <button
                                  className="text-to-img-view-btn download-btn"
                                  onClick={() => handleDeleteImage(item._id)}
                                  title="Delete Image"
                                >
                                  <i className="fa-solid fa-trash"></i>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modal */}
        {showModal && selectedImage && (
          <div className="image-modal-overlay" onClick={handleModalClose}>
            <div
              className="image-modal-text-image"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <h3>Image Details</h3>
                <button className="modal-close-btn" onClick={handleModalClose}>
                  <i className="fas fa-times"></i>
                </button>
              </div>
              <div className="modal-content-text-to-img">
                <div className="modal-image-section">
                  <div className="modal-image-container">
                    <button
                      className="nav-btn nav-btn-left"
                      onClick={handlePrevImage}
                      disabled={imageList.length <= 1}
                    >
                      <i className="fas fa-chevron-left"></i>
                    </button>

                    <img
                      src={`${apiConfig.imageUrl}/${selectedImage.url}`}
                      className="modal-image"
                      alt="Selected Image"
                    />

                    <button
                      className="nav-btn nav-btn-right"
                      onClick={handleNextImage}
                      disabled={imageList.length <= 1}
                    >
                      <i className="fas fa-chevron-right"></i>
                    </button>

                    <button
                      className="modal-download-btn"
                      onClick={() =>
                        handleDownloadImage(
                          selectedImage.url,
                          `image-${selectedImage._id}.png`
                        )
                      }
                      title="Download Image"
                    >
                      <i className="fas fa-download"></i>
                    </button>
                  </div>
                </div>

                <div className="modal-details-section">
                  <div className="prompt-section">
                    <div className="prompt-label">
                      <i className="fas fa-comment-alt"></i>
                      Prompt
                    </div>
                    <div className="prompt-text">
                      {selectedImage.imagePrompt}
                    </div>
                  </div>
                  <div className="detail-grid-text-to-img">
                    <div className="detail-item">
                      <span className="detail-label">Date</span>
                      <span className="detail-value date">
                        {new Date(selectedImage.timestamp).toLocaleDateString(
                          "en-US",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }
                        )}
                      </span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">Resolution</span>
                      <span
                        className={`detail-value ${
                          !selectedImage.imageSize ? "none" : ""
                        }`}
                      >
                        {selectedImage.imageSize || "None"}
                      </span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">Credit</span>
                      <span className="detail-value credit">1</span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">AI Model</span>
                      <span className="detail-value model">DE | dall-e-3</span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">Art Style</span>
                      <span
                        className={`detail-value ${
                          !selectedImage.imageStyle ? "none" : ""
                        }`}
                      >
                        {selectedImage.imageStyle || "None"}
                      </span>
                    </div>

                    <div className="detail-item">
                      <span className="detail-label">Mood</span>
                      <span
                        className={`detail-value ${
                          !selectedImage.imageMode ? "none" : ""
                        }`}
                      >
                        {selectedImage.imageMode || "None"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default CreateImagePage;
