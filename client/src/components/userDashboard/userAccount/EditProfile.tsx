import React, { useState } from "react";
import { useUserStore } from "../../../zustand/userDetailsStore";

const EditProfile: React.FC = () => {
  const userData = useUserStore((state) => state.userData);
  const setUserData = useUserStore((state) => state.setUserData);

  const [formData, setFormData] = useState({
    fullName: userData?.name || "",
    jobRole: userData?.jobRole || "",
    email: userData?.email || "",
    phoneNumber: userData?.phoneNumber || "",
    companyName: userData?.companyName || "",
    companyWebsite: userData?.companyWebsite || "",
    addressLine: userData?.addressLine || "",
    city: userData?.city || "",
    postalCode: userData?.postalCode || "",
    country: userData?.country || "",
  });

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        data.append(key, value);
      });

      if (avatarFile) {
        data.append("avatar", avatarFile);
      }

      const res = await fetch(`/api/user/update-profile`, {
        method: "PUT",
        body: data,
      });

      if (!res.ok) throw new Error("Update failed");

      const updated = await res.json();
      setUserData(updated);
      setSuccessMsg("Profile updated successfully!");
    } catch (err) {
      setErrorMsg("Something went wrong while updating.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="edit-profile">
      <div className="header">
        <h4>Edit Profile</h4>
        {successMsg && <div className="alert alert-success">{successMsg}</div>}
        {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}
      </div>

      <form onSubmit={handleSubmit}>
        <div className="row mb-3">
          <div className="col-md-6 input-filed-item-smart-ai">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
            />
          </div>
          <div className="col-md-6 input-filed-item-smart-ai">
            <label className="form-label">Last Name</label>
            <input
              type="text"
              name="jobRole"
              value={formData.jobRole}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="row mb-3">
          <div className="col-md-6 input-filed-item-smart-ai">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
            />
          </div>
          <div className="col-md-6 input-filed-item-smart-ai">
            <label className="form-label">Phone Number</label>
            <div className="input-group">
              <span className="input-group-text">🇺🇸</span>
              <input
                type="number"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                className="form-control"
              />
            </div>
          </div>
        </div>

        <div className="row mb-3">
          <div className="col-md-6 input-filed-item-smart-ai">
            <label className="form-label">Profile Picture</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
              className="form-control"
            />
          </div>
          <div className="col-md-6 input-filed-item-smart-ai">
            <label className="form-label">Company Name</label>
            <input
              type="text"
              name="companyName"
              value={formData.companyName}
              onChange={handleChange}
            />
          </div>
        </div>
        <div className="row mb-3">
          <div className="col-12 input-filed-item-smart-ai">
            <label className="form-label">Address Line</label>
            <input
              type="text"
              name="addressLine"
              value={formData.addressLine}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="row mb-3">
          <div className="col-md-4 input-filed-item-smart-ai">
            <label className="form-label">City</label>
            <input
              type="text"
              name="city"
              value={formData.city}
              onChange={handleChange}
            />
          </div>
          <div className="col-md-4 input-filed-item-smart-ai">
            <label className="form-label">Postal Code</label>
            <input
              type="text"
              name="postalCode"
              value={formData.postalCode}
              onChange={handleChange}
            />
          </div>
          <div className="col-md-4 input-filed-item-smart-ai">
            <label className="form-label">Country</label>
            <input
              type="text"
              name="country"
              value={formData.country}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="profile-setting-update-button pt-4">
          <button
            type="submit"
            className="generate-btn btn-image"
            disabled={loading}
          >
            <span className="btn-icon">✨</span>
            {loading ? "Updating..." : "UPDATE"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditProfile;
