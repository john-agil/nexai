import jwt from "jsonwebtoken";
const verifyToken = (req, res, next) => {
  const token = req.headers.token || req.headers.authorization;

  if (!token) {
    return res.status(401).json({ status: "unauthorized", error: "Token not provided" });
  }

  jwt.verify(token, process.env.JWT_SECRET || "dfhdiuru238437@#", (err, decoded) => {
    if (err) {
      console.error("JWT verification error:", err.message);
      return res.status(401).json({ status: "unauthorized", error: "Invalid or expired token" });
    }

    req.headers.email = decoded.email;
    next();
  });
};

export default verifyToken;
