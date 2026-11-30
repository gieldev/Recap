const router = require("express").Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

// Find user
router.post("/signin", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate if there is email and password
    if (!email || !password) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // Find user using findOne method
    const user = await User.findOne({ email });

    // Validate if user exist
    if (!user) {
      return res.status(400).json({
        message: "User does not exist",
      });
    }

    // Hash password and compare to the hashed password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    // Validate if password is valid
    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Invalid password",
      });
    }

    // Give token
    const token = jwt.sign(
      {
        id: user._id,
        username: user.username,
      },
      process.env.JWT_TOKEN_KEY,
      {
        expiresIn: "7d",
      },
    );

    return res.status(200).json({
      message: "Signed in successfully",
      token,
      user: {
        username: user.username,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Sign in error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
});

// Create user
router.post("/signup", async (req, res) => {
  try {
    const { username, email, password, confirmPassword} = req.body;

    // Validate if fields are filled
    if (!username || !email || !password || !confirmPassword) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // Validate that the password is confirmed
    if (password !== confirmPassword) {
      return res.status(400).json({
        message: "Password do not match",
      });
    }

    // Check if user exists using findOne method on the email
    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create password in MongoDB using create method
    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    // Give token
    const token = jwt.sign(
      {
        id: newUser._id,
        username: newUser.username,
      },
      process.env.JWT_TOKEN_KEY,
      {
        expiresIn: "7d",
      },
    );

    return res.status(201).json({
      message: "User created successfully",
      token,
      user: {
        username: newUser.username,
      },
    });

  } catch (error) {
    return res.status(500).json({
      message: "Server error",
    });
  }
});

module.exports = router;