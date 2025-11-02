import React, { useState } from "react";
import images from "../../../../assets/image/Home-02/AllIamge";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import axiosInstance from "../../../../utils/baseUrl";
import { useAuth } from "../../../../context/AuthContext";
import { useUserStore } from "../../../../zustand/userDetailsStore";
import { updateSessionUser } from "../../../../utils/userSession";
import imgeRight from "../../../../assets/image/Home-02/authPages/Thumbnail.png";
import { useGoogleLogin } from "@react-oauth/google";
import { AiOutlineEye, AiOutlineEyeInvisible } from "react-icons/ai";

const AdminLoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const setUserData = useUserStore((state) => state.setUserData);

  // Function to fetch user data after successful login
  const fetchUserData = async (token: string) => {
    try {
      const headers = { headers: { token } };
      const response = await axiosInstance.get("/getUserDetails", headers);
      const userData = response.data.data;
      setUserData(userData);
      updateSessionUser(userData);
      return userData;
    } catch (error) {
      console.error("❌ Failed to fetch user data:", error);
      throw error;
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return toast.error("Email is required");
    if (!password.trim()) return toast.error("Password is required");

    setIsLoading(true);
    try {
      const response = await axiosInstance.post("/authLogin", {
        email,
        password,
      });
      const { status, message, role, token } = response.data;

      if (status === "success") {
        toast.success(message || "Login successful!");
        login(token, role);

        // Fetch user data before navigating
        await fetchUserData(token);

        setEmail("");
        setPassword("");
        navigate("/dashboard", { replace: true });
      } else {
        toast.error(message || "Login failed.");
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || "Something went wrong!";
      toast.error(msg);
      console.error("Login Error:", msg);
    } finally {
      setIsLoading(false);
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: async (codeResponse) => {
      setIsLoading(true);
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

          // Set user data in store
          setUserData(userData);
          updateSessionUser(userData);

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
      } finally {
        setIsLoading(false);
      }
    },
    onError: (error) => {
      console.error("Google login error:", error);
      toast.error("Google login failed. Please try again.");
    },
  });

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <>
      <div className="login-fullscreen-container">
        <div className="login-left-section">
          {/* <HomeNavbar /> */}
          <div className="auth-card">
            <h2>Welcome to Admin</h2>
            <p className="text-center mb-4">Login to your account</p>
            <div className="social-login">
              <button
                className="btn-social google-icon-login"
                type="button"
                onClick={() => googleLogin()}
                disabled={isLoading}
              >
                <img src={images.AuthIconGoogle} alt="Google" />
                Log in with Google
              </button>
              <button
                className="btn-social facebook-icon-login"
                disabled={isLoading}
              >
                <img src={images.AuthIconFacebook} alt="Facebook" />
                Log in with Facebook
              </button>
            </div>
            <div className="auth-divider">
              <span>OR</span>
            </div>
            <form>
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <div className="input-with-icon">
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="smartai@gmail.com"
                    autoComplete="off"
                    disabled={isLoading}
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
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    autoComplete="off"
                    disabled={isLoading}
                  />
                  <div
                    className="input-icon"
                    onClick={togglePasswordVisibility}
                    style={{ cursor: "pointer" }}
                  >
                    {showPassword ? (
                      <AiOutlineEyeInvisible size={20} color="#666" />
                    ) : (
                      <AiOutlineEye size={20} color="#5956ffff" />
                    )}
                  </div>
                </div>
              </div>
              <h5 className="forget-password-title">
                <Link to="/forgat-password">Forget Password</Link>
              </h5>
              <button
                className="btn-signup"
                onClick={handleLogin}
                disabled={isLoading}
              >
                {isLoading ? "Logging in..." : "Log-in"}
              </button>
            </form>
            <p className="login-link">
              Don't have an account? <Link to="/admin-register">Signup</Link>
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

export default AdminLoginPage;
