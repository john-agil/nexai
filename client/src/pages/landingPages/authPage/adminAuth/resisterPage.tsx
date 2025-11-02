import React, { useState } from "react";
import images from "../../../../assets/image/Home-02/AllIamge";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import imgeRight from "../../../../assets/image/Home-02/authPages/Thumbnail.png";
import axiosInstance from "../../../../utils/baseUrl";
import { useGoogleLogin } from "@react-oauth/google";

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const auth = "admin";

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) return toast.error("Full name is required");
    if (!email.trim()) return toast.error("Email is required");
    if (!password.trim()) return toast.error("Password is required");
    if (!confirmPassword.trim())
      return toast.error("Confirm password is required");
    if (password !== confirmPassword)
      return toast.error("Passwords do not match");

    try {
      const response = await axiosInstance.post("/authRegistration", {
        name: fullName,
        email,
        password,
        auth,
      });

      if (response.status === 201) {
        toast.success("Registration successful!");
        setFullName("");
        setEmail("");
        setPassword("");
        setConfirmPassword("");

        setTimeout(() => {
          navigate("/login");
        }, 1500);
      }
    } catch (error: any) {
      console.error("Registration Error:", error);

      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Registration failed. Please try again.");
      }
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: async (codeResponse) => {
      try {
        const token = codeResponse.access_token;

        const response = await axiosInstance.post(
          "/login-with-google-account",
          {
            token: token,
          }
        );

        if (response.status === 200) {
          toast.success("Login successful!");

          const { token: jwtToken, data: userData } = response.data;
          localStorage.setItem("authToken", jwtToken);
          localStorage.setItem("userData", JSON.stringify(userData));

          setTimeout(() => {
            navigate("/");
          }, 1000);
        } else {
          toast.error("Failed to Login. Please try again.");
        }
      } catch (error: any) {
        console.error("Error processing Google login:", error);

        if (
          error.response &&
          error.response.data &&
          error.response.data.error
        ) {
          toast.error(error.response.data.error);
        } else {
          toast.error("Request failed. Please try again.");
        }
      }
    },
    onError: (error) => {
      console.error("Google login error:", error);
      toast.error("Google login failed. Please try again.");
    },
  });

  return (
    <>
      <div className="login-fullscreen-container">
        <div className="login-left-section">
          <div className="auth-card">
            <h2>Welcome to Admin</h2>
            <p className="text-center mb-4">Create your Account</p>

            <div className="social-login">
              <button
                className="btn-social google-icon-login"
                onClick={() => googleLogin()}
                type="button"
              >
                <img
                  src={images.AuthIconGoogle}
                  alt="Google"
                  className="social-icon-top-section"
                />
                Log in with Google
              </button>
              <button className="btn-social facebook-icon-login">
                <img
                  src={images.AuthIconFacebook}
                  alt="Facebook"
                  className="social-icon-top-section"
                />
                Log in with Facebook
              </button>
            </div>

            <div className="auth-divider">
              <span>OR</span>
            </div>

            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label htmlFor="fullName">Full Name</label>
                <div className="input-with-icon">
                  <input
                    type="text"
                    id="fullName"
                    placeholder="Type your full name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                  <div className="input-icon">
                    <img
                      src={images.emailIcon}
                      alt="email-Icon"
                      className="social-icon"
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <div className="input-with-icon">
                  <input
                    type="email"
                    id="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <div className="input-icon">
                    <img
                      src={images.emailIcon}
                      alt="email-Icon"
                      className="social-icon"
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <div className="input-with-icon">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <div
                    className="input-icon"
                    style={{ cursor: "pointer" }}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <img
                      src={images.lockIcon}
                      alt="lock-Icon"
                      className="social-icon"
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="confirm-password">Confirm Password</label>
                <div className="input-with-icon">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirm-password"
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <div
                    className="input-icon"
                    style={{ cursor: "pointer" }}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <img
                      src={images.lockIcon}
                      alt="lock-Icon"
                      className="social-icon"
                    />
                  </div>
                </div>
              </div>

              <button type="submit" className="btn-signup">
                Signup
              </button>
            </form>

            <p className="login-link">
              Already have an account? <Link to="/admin-login">Login</Link>
            </p>
          </div>
        </div>
        <div className="login-right-section">
          <img
            src={imgeRight}
            alt="Login Banner"
            className="login-right-image"
          />
        </div>
      </div>
    </>
  );
};

export default RegisterPage;
