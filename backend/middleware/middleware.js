const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  // Check for token
  if (!token) {
    return res.status(401).json({
      message: "Token missing",
    });
  }

  try {
    // Decode token
    const decoded = jwt.verify(token, process.env.JWT_TOKEN_KEY);

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

module.exports = authMiddleware;
