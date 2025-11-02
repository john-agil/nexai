
import jwt from "jsonwebtoken";

const jwtMiddleware = (req, res, next) => {
  const token = req.headers.token;

  if (!token) {
    return res.status(401).json({ status: "unauthorized", error: "Token missing" });
  }

  jwt.verify(token, "dfhdiuru238437@#", (error, decoded) => {
    if (error) {
      console.error("JWT verification error:", error.message);
      return res.status(401).json({ status: "unauthorized", error: "Invalid token" });
    }

    req.headers.email = decoded.email;
    next();
  });
};

export default jwtMiddleware;
