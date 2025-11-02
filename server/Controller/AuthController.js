import userModel from "../DataModel/AuthDataModel.js";
import packModel from "../DataModel/packageModel.js";

import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import otpModel from "../DataModel/OtpModel.js";
import sendEmail from "../Utility/EmailDomain.js";

// login with google
export const googleLogin = async (req, res) => {
  const { email, userName, name, image, refId } = req.userInfo;
  try {
    let user = await userModel.findOne({ email });
    if (!user) {
      user = new userModel({ email, name, userName, image, refId });
      await user.save();
    }
    const payload = {
      exp: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
      data: user.email,
    };
    const token = jwt.sign(payload, "dfhdiuru238437@#");
    res.status(200).json({ status: "success", token: token, data: user });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const authRegistration = async (req, res) => {
  try {
    const { name, userName, email, auth, password, refId } = req.body;
    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        status: "failed",
        message: "Email address already exists",
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await userModel.create({
      name,
      userName,
      email,
      auth: auth,
      password: hashedPassword,
      refId: refId,
    });
    res.status(201).json({
      status: "success",
      message: "User registered successfully",
      data: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        userName: newUser.userName,
        auth: newUser.auth,
        refId: newUser.refId,
      },
    });
  } catch (error) {
    console.error("Error registering user:", error.message);
    res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

export const authLogin = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(401).json({
        status: "failed",
        message: "Not found Email",
      });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({
        status: "failed",
        message: "Invalid password",
      });
    }

    const payload = {
      id: user._id,
      role: user.auth || "user",
      email: user.email,
    };

    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET || "dfhdiuru238437@#",
      {
        expiresIn: "1d",
      }
    );

    const { password: _, ...userData } = user._doc;

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      token,
      role: payload.role,
      data: userData,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      status: "error",
      message: "Server error, please try again later.",
    });
  }
};

export const totalPaidUserList = async (req, res) => {
  try {
    const searchValue = req.params.searchKeyword;

    const searchRgx = new RegExp(searchValue, "i");
    const searchQuery =
      searchValue !== "0"
        ? {
            $or: [
              { name: searchRgx },
              { email: searchRgx },
              { plan: searchRgx },
              { packageTime: searchRgx },
            ],
          }
        : {};

    const users = await userModel
      .find({
        $and: [searchQuery, { auth: "user" }, { plan: { $ne: "Free" } }],
      })
      .sort({ Date: -1 });

    res.status(200).json({
      status: "success",
      data: {
        receiveUserList: users,
      },
    });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const getUserDetails = async (req, res) => {
  try {
    const email = req.headers["email"];
    const data = await userModel.aggregate([
      { $match: { email: email } },
      {
        $project: {
          _id: 1,
          name: 1,
          userName: 1,
          email: 1,
          image: 1,
          auth: 1,
          plan: 1,
          packageTime: 1,
          Date: 1,
          apiUseTextToImage: 1,
          apiUseImagination: 1,
          apiUseImageCaption: 1,
          apiUseFreeLimit: 1,
          apiUseChatImageLimit: 1,
          apiUseImageAudioLimit: 1,
          apiUseScratchToCodeLimit: 1,
          apiUseGrammarChekiangLimit: 1,
          apiUseTextToParaphraserLimit: 1,
          apiUseAiChatAssistantLimit: 1,
          apiUseAiTemplateLimit: 1,
          apiUseEditAudioLimit: 1,
          apiUseVideoToTextLimit: 1,
          apiUseAiVisionLimit: 1,
          apiUseWebScriptingLimit: 1,
          apiUseYouTubeAnalyserLimit: 1,
          apiUseAiRewriterLimit: 1,
          apiUseSpeechToTextLimit: 1,
          apiUseAiVoiceoverLimit: 1,
          apiUseAiCodeGenerateLimit: 1,
          apiUseTextParaphraser: 1,
          selectedVIPAssistant: 1,
          selectedPremiumAssistant: 1,
          apiUseAiMcpSmartMailerLimit: 1,
          apiUsePersonalDataAnalyzeLimit: 1,
        },
      },
    ]);

    if (data.length === 0) {
      return res
        .status(404)
        .json({ status: "failed", message: "User not found" });
    }

    res.status(200).json({ message: "success", data: data[0] });
  } catch (error) {
    res.status(500).json({ message: "failed", error: error.message });
  }
};

export const totalLimit = async (req, res) => {
  const token = req.headers.token;

  try {
    jwt.verify(token, "dfhdiuru238437@#", async (error, decoded) => {
      if (error) {
        return res
          .status(401)
          .json({ status: "unauthorized", error: "Invalid token" });
      }

      const email = decoded.email;
      const user = await userModel.findOne({ email: email });

      if (!user) {
        return res
          .status(404)
          .json({ status: "failed", message: "User not found" });
      }

      const userPackage = user.plan;
      const userPackageTime = user.packageTime;

      if (!userPackage || !userPackageTime) {
        return res.status(400).json({
          status: "failed",
          message: "User package information missing",
        });
      }

      const packageMatch = await packModel.findOne({
        packageType: userPackage,
        packageDuration: userPackageTime,
      });

      if (!packageMatch) {
        return res.status(400).json({
          status: "failed",
          message: "Package information not found",
        });
      }

      if (global._io) {
        global._io.emit("packageLimitFetched", {
          email: user.email,
          plan: user.plan,
          limits: packageMatch,
        });
      }

      res.status(200).json({ status: "success", data: packageMatch });
    });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const verifyEmail = async (req, res) => {
  const email = req.body.email;
  const OTPCode = Math.floor(100000 + Math.random() * 900000);
  try {
    const UserCount = await userModel.aggregate([
      { $match: { email: email } },
      { $count: "total" },
    ]);

    if (UserCount.length > 0) {
      await otpModel.create({ email: email, OTP: OTPCode });
      await sendEmail(
        email,
        `Your OTP code is: ${OTPCode}`,
        "OTP verification Code"
      );

      res.status(200).json({ status: "success", data: email });
    } else {
      res.status(404).json({ status: "error", message: "User not found" });
    }
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ status: "error", message: "Failed to send OTP code" });
  }
};

export const recoverVerifyOTP = async (req, res) => {
  const { email, OTP } = req.body;
  const status = 0;
  const statusUpdate = 1;

  if (!email || !OTP) {
    return res
      .status(400)
      .json({ status: "failed", message: "Email and OTP are required." });
  }

  try {
    const existingOTP = await otpModel.findOne({ email, OTP, status });

    if (!existingOTP) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid or already used OTP." });
    }

    const updated = await otpModel.findOneAndUpdate(
      { email, OTP, status },
      { status: statusUpdate },
      { new: true }
    );

    return res.status(200).json({
      status: "success",
      message: "OTP verified successfully.",
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({
      status: "failed",
      message: "Server error.",
      error: error.message,
    });
  }
};

export const recoverRestPassword = async (req, res) => {
  const { email, OTP, password } = req.body;

  if (!email || !OTP || !password) {
    return res.status(400).json({
      status: false,
      message: "Email, OTP, and password are required.",
    });
  }

  try {
    const otpRecord = await otpModel.findOne({ email, OTP, status: 1 });

    if (!otpRecord) {
      return res.status(400).json({
        status: false,
        message: "Invalid or expired OTP.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const passwordUpdateResult = await userModel.updateOne(
      { email },
      { password: hashedPassword }
    );

    // Mark OTP as used to prevent reuse
    await otpModel.updateOne({ _id: otpRecord._id }, { status: 0 });

    return res.status(200).json({
      status: true,
      message: "Password has been reset successfully.",
      data: passwordUpdateResult,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: "Server error while resetting password.",
      error: error.message,
    });
  }
};

export default {
  authRegistration,
  authLogin,
  getUserDetails,
  verifyEmail,
  recoverVerifyOTP,
  recoverRestPassword,
  totalLimit,
  googleLogin,
  totalPaidUserList,
};
