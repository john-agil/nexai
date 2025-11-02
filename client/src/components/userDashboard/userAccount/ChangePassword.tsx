import React, { useState } from "react";
import { toast } from "react-toastify";

const ChangePassword: React.FC = () => {
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData({
      ...passwordData,
      [name]: value,
    });

    if (errors[name as keyof typeof errors]) {
      setErrors({ ...errors, [name]: "" });
    }
  };

  const validate = () => {
    let isValid = true;
    const newErrors = { ...errors };

    if (!passwordData.currentPassword) {
      newErrors.currentPassword = "Current password is required";
      isValid = false;
    }

    if (!passwordData.newPassword) {
      newErrors.newPassword = "New password is required";
      isValid = false;
    } else if (passwordData.newPassword.length < 8) {
      newErrors.newPassword = "Password must be at least 8 characters";
      isValid = false;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const response = await fetch("/api/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwordData),
      });

      const result = await response.json();

      if (response.ok) {
        toast.success("✅ Password changed successfully");
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      } else {
        toast.error(result.message || "❌ Failed to change password");
      }
    } catch (error) {
      toast.error("❌ Something went wrong");
    }
  };

  return (
    <div className="change-password">
      <div className="mb-4">
        <h4>Change Password</h4>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="row mb-3">
          <div className="col-12 input-filed-item-smart-ai">
            <label htmlFor="currentPassword" className="form-label">
              Current Password
            </label>
            <input
              type="password"
              id="currentPassword"
              name="currentPassword"
              value={passwordData.currentPassword}
              onChange={handleChange}
            />
            {errors.currentPassword && (
              <div className="text-danger">{errors.currentPassword}</div>
            )}
          </div>
        </div>

        <div className="row mb-3">
          <div className="col-12 input-filed-item-smart-ai">
            <label htmlFor="newPassword" className="form-label">
              New Password
            </label>
            <input
              type="password"
              id="newPassword"
              name="newPassword"
              value={passwordData.newPassword}
              onChange={handleChange}
            />
            {errors.newPassword && (
              <div className="text-danger">{errors.newPassword}</div>
            )}
          </div>
        </div>

        <div className="row mb-4">
          <div className="col-12 input-filed-item-smart-ai">
            <label htmlFor="confirmPassword" className="form-label">
              Confirm New Password
            </label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={passwordData.confirmPassword}
              onChange={handleChange}
            />
            {errors.confirmPassword && (
              <div className="text-danger">{errors.confirmPassword}</div>
            )}
          </div>
        </div>

        <div className="d-flex profile-setting-update-button ">
          <button type="submit" className="generate-btn btn-image">
            Update Password
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChangePassword;
