import axios from "axios";

const googleVerify = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        status: "failed",
        error: "Access token is required",
      });
    }

    const response = await axios.get(
      `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${token}`
    );

    const { email, name, given_name, picture } = response.data;

    if (!email || !name) {
      return res.status(400).json({
        status: "failed",
        error: "Invalid Google token or insufficient user information",
      });
    }

    req.userInfo = {
      email,
      name,
      userName: given_name || name,
      image: picture || null,
    };

    next();
  } catch (error) {
    console.error("Error verifying Google token:", error);

    if (error.response) {
      const status = error.response.status;
      if (status === 401) {
        return res.status(401).json({
          status: "failed",
          error: "Invalid or expired Google access token",
        });
      }

      return res.status(400).json({
        status: "failed",
        error: "Failed to verify Google token",
      });
    }

    res.status(500).json({
      status: "failed",
      error: "Internal Server Error",
    });
  }
};

export default googleVerify;
