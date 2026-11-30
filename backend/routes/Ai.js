const router = require("express").Router();
const { GoogleGenAI } = require("@google/genai");
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const QuizMultipleChoice = require("../models/QuizMultipleChoice");

const quizMultipleChoice = {
  type: "array",
  items: {
    type: "object",
    properties: {
      question: {
        type: "string",
      },
      options: {
        type: "array",
        items: {
          type: "string",
        },
        minItems: 4,
        maxItems: 4,
      },
      answer: {
        type: "integer",
        minimum: 0,
        maximum: 3,
      },
      explanation: {
        type: "string",
      },
    },
    required: ["question", "options", "answer", "explanation"],
  },
};

router.post("/create/quiz/multiple-choices", async (req, res) => {
  try {
    const { topic, description, numItems, quizType, learningMaterials } =
      req.body;

    if (!Array.isArray(learningMaterials)) {
      return res.status(400).json({
        message: "Not an array",
      });
    }

    if (learningMaterials.length > 4) {
      return res.status(400).json({
        message: "cap",
      });
    }

    if (!learningMaterials.every((item) => typeof item === "string")) {
      return res.status(400).json({
        message: "Not string",
      });
    }

    const numItemsPerMaterial = numItems / learningMaterials.length;
    const missingItems = numItems % learningMaterials.length;

    let wholeResponse;
    let remainderResponse;

    const finalReviewer = [];

    for (let i = 0; i < learningMaterials.length; i++) {
      wholeResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `
        TOPIC: ${topic}

        REQUIRED NUMBER OF QUESTIONS: ${Math.floor(numItemsPerMaterial)}

        LEARNING MATERIAL: ${learningMaterials[i]}

        REMINDER: Use ONLY the learning material above. Output EXACTLY ${Math.floor(numItemsPerMaterial)} questions. 
        If the material cannot support that many distinct questions, 
        produce as many as it supports rather than inventing content.
      `,
        config: {
          systemInstruction:
            "Generate a multiple-choice quiz strictly from the provided learning material. " +
            "Use ONLY information stated in the material. Never invent facts or use outside knowledge. " +
            "Every correct answer must be directly supported by the material. " +
            "Distractors must be plausible but clearly incorrect according to the material. " +
            "Each question must have exactly four options and exactly one correct answer. " +
            "Do not use 'all of the above' or 'none of the above'. " +
            "Spread correct answers across all four positions. " +
            "Cover important concepts, definitions, key terms, processes, and distinctions; avoid trivial or repetitive questions. " +
            "Ignore page numbers, headers, footers, and reference lists. " +
            "If a required number of questions is given, output EXACTLY that number. " +
            "If the material cannot support that many distinct questions, produce as many as it supports rather than inventing content. " +
            "Return the quiz in the required JSON schema.",
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: quizMultipleChoice,
        },
      });

      const wholeReviewer = JSON.parse(wholeResponse.text);

      finalReviewer.push(...wholeReviewer);
    }

    if (missingItems > 0) {
      remainderResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `
        TOPIC: ${topic}

        REQUIRED NUMBER OF QUESTIONS: ${missingItems}

        LEARNING MATERIAL: ${learningMaterials[0]}

        REMINDER: Use ONLY the learning material above. Output EXACTLY ${missingItems} questions. 
        If the material cannot support that many distinct questions, 
        produce as many as it supports rather than inventing content.
      `,
        config: {
          systemInstruction:
            "Generate a multiple-choice quiz strictly from the provided learning material. " +
            "Use ONLY information stated in the material. Never invent facts or use outside knowledge. " +
            "Every correct answer must be directly supported by the material. " +
            "Distractors must be plausible but clearly incorrect according to the material. " +
            "Each question must have exactly four options and exactly one correct answer. " +
            "Do not use 'all of the above' or 'none of the above'. " +
            "Spread correct answers across all four positions. " +
            "Cover important concepts, definitions, key terms, processes, and distinctions; avoid trivial or repetitive questions. " +
            "Ignore page numbers, headers, footers, and reference lists. " +
            "If a required number of questions is given, output EXACTLY that number. " +
            "If the material cannot support that many distinct questions, produce as many as it supports rather than inventing content. " +
            "Return the quiz in the required JSON schema.",
          temperature: 0.2,
          responseMimeType: "application/json",
          responseSchema: quizMultipleChoice,
        },
      });

      const remainderReviewer = JSON.parse(remainderResponse.text);

      finalReviewer.push(...remainderReviewer);
    }

    const requestedItems = Number(numItems);

    if (finalReviewer.length !== requestedItems) {
      console.log("Requested:", requestedItems);
      console.log("Generated:", finalReviewer.length);

      return res.status(502).json({
        error: "Quiz had the wrong number of questions.",
        requested: requestedItems,
        generated: finalReviewer.length,
      });
    }

    const newQuiz = await QuizMultipleChoice.create({
      user: req.user.id,
      topic: topic,
      description: description,
      quizType: quizType,
      questions: finalReviewer,
    });

    return res.status(201).json({
      message: "Quiz generated successfully.",
      quizId: newQuiz._id,
      quiz: finalReviewer,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(error.status || 500)
      .json({ error: "Failed to generate quiz." });
  }
});

module.exports = router;
