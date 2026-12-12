import { generateQuiz as generateQuizService } from "../services/quizGenerationService.js";
import { fetchTutorialById } from "../services/tutorialService.js";
import { extractHeading } from "../utils/helper.js";

export const generateQuiz = async (req, res) => {
  const { tutorialId, level, userId } = req.body;
  const result = await generateQuizService({ tutorialId, level, userId });

  return res.status(200).json({
    success: true,
    message: "Quiz generated successfully",
    ...result,
  });
};

export const getTutorialHeading = async (req, res) => {
  const { tutorialId } = req.query;
  const tutorial = await fetchTutorialById(tutorialId);
  const heading =
    tutorial.format === "markdown" ? tutorial.title : extractHeading(tutorial.content || "");

  return res.status(200).json({
    success: true,
    heading: heading || tutorial.title || `Tutorial ${tutorialId}`,
  });
};
