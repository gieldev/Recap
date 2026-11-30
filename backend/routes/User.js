const router = require("express").Router();

const QuizMultipleChoice = require("../models/QuizMultipleChoice");
const {
  MultipleChoicesDownloadHTML,
} = require("../utils/MultipleChoicesDownloadHTML.js");

// Get user reviewers
router.get("/reviewers", async (req, res) => {
  try {
    // Get reviewers from MongoDB using find method
    const reviewers = await QuizMultipleChoice.find({ user: req.user.id });

    return res.status(200).json({
      message: "Reviewers retrieved successfully.",
      reviewers: reviewers,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// Retrive reviewer contents
router.get("/find/:id", async (req, res) => {
  try {
    const quizId = req.params.id;

    // Find reviewer using findById method 
    const quiz = await QuizMultipleChoice.findById(quizId);

    // Validate if quiz isnt found
    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found" });
    }

    return res.status(200).json({
      message: "Quiz retrieved successfully.",
      quiz: quiz,
    });
  } catch (error) {}
});

// Delete a reviewer
router.delete("/reviewers/delete", async (req, res) => {
  try {
    const { id } = req.body;

    // Delete reviewer from MongoDB using findByIdAndDelete method
    const reviewer = await QuizMultipleChoice.findByIdAndDelete(id);

    // Validation if reviewer does exist
    if (!reviewer) {
      return res.status(404).json({
        message: "reviewer not found",
      });
    }

    return res.status(200).json({
      message: "reviewer deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// Download a reviewer
router.post("/reviewers/download", async (req, res) => {
  try {
    const { id } = req.body;

    // Find the specific reviewer using findOne method
    const reviewer = await QuizMultipleChoice.findOne({
      _id: id,
      user: req.user.id,
    });
    // Validation if reviewer does exist
    if (!reviewer) {
      return res.status(404).json({
        message: "Reviewer not found",
      });
    }

    // Generate downloadable reviewer
    const html = MultipleChoicesDownloadHTML(reviewer);

    const filename =
      `${reviewer.topic}`.replace(/[^a-zA-Z0-9-_ ]/g, "").trim() || "reviewer";

    res.setHeader("Content-Type", "text/html; charset=utf-8");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}.html"`,
    );

    return res.send(html);
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
});

module.exports = router;
