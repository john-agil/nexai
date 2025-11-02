
import React, { useState } from "react";
import { IoClose } from "react-icons/io5";
import adminImage from "../assets/image/admin/allImage";
import { useNavigate } from "react-router-dom";


const CommonTrailBar: React.FC = () => {
    const [isVisible, setIsVisible] = useState(true);
    const navigate = useNavigate()

    const handleClose = () => {
        setIsVisible(false);
    };

    return isVisible ? (
        <div className="offer-card-section">
            <div className="row">
                <div className="col-10 col-sm-10 col-md-10 col-lg-10 col-xl-10 col-xxl-11">
                    <div className="plan-offer-trial-content">
                        <div className="row">
                            <div className="col-sm-12 col-md-12 col-lg-8 col-xl-8 ">
                                <h3>Your trial expires in <strong>10 Days</strong>. To maintain access Upgrade to Pro</h3>
                            </div>
                            <div className="col-sm-12 col-md-12 col-lg-4 col-xl-4">
                                <div className="upgrade-btn" onClick={() => navigate("/pricingplan")}>
                                    <img src={adminImage.offerButtonIcon} alt="smart ai" />
                                    <button>
                                        Upgrade Plan
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-2 col-sm-2 col-md-2 col-lg-2 col-xl-1 col-xxl-1 plan-trill-close-icon" onClick={handleClose} style={{ cursor: "pointer" }}>
                    <IoClose />
                </div>
            </div>
        </div>
    ) : null;
};

export default CommonTrailBar;


