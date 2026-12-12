import { generateHint, generateSummary } from "../services/assistService.js";
import { getInsights, saveReflection } from "../services/insightsService.js";
import { askAboutQuestion } from "../services/askService.js";
import { getDueConcepts } from "../services/reviewService.js";
import {
  listQuestionsForAdmin,
  reportQuestion,
  restoreQuestion,
  retireQuestion,
} from "../services/statsService.js";
import { fetchTutorialById } from "../services/tutorialService.js";

export const getHint = async (req, res) => {
  const result = await generateHint(req.body);
  return res.json({ success: true, ...result });
};

export const getSummary = async (req, res) => {
  const result = await generateSummary(req.body);
  return res.json({ success: true, ...result });
};

export const postReflection = async (req, res) => {
  const reflection = await saveReflection(req.body);
  return res.json({ success: true, message: "Reflection saved", reflection });
};

export const getQuizInsights = async (req, res) => {
  const { userId, tutorialId } = req.query;
  const insights = await getInsights(userId, tutorialId);
  return res.json({ success: true, insights });
};

export const askQuestion = async (req, res) => {
  const result = await askAboutQuestion({ ...req.body, ip: req.ip });
  return res.json({ success: true, ...result });
};

export const postReport = async (req, res) => {
  const result = await reportQuestion(req.body);
  return res.json({ success: true, message: "Laporan diterima. Terima kasih.", ...result });
};

export const getDue = async (req, res) => {
  const due = await getDueConcepts(req.query.userId);
  return res.json({ success: true, count: due.length, due });
};

export const adminListQuestions = async (req, res) => {
  const { tutorialId, flagged } = req.query;
  const tutorial = await fetchTutorialById(tutorialId);
  const questions = await listQuestionsForAdmin({
    tutorialId,
    version: tutorial.version,
    onlyFlagged: flagged,
  });
  return res.json({ success: true, count: questions.length, questions });
};

export const adminRetire = async (req, res) => {
  await retireQuestion(req.body.tutorialId, req.params.id);
  return res.json({ success: true, message: "Soal dikeluarkan dari bank." });
};

export const adminRestore = async (req, res) => {
  await restoreQuestion(req.body.tutorialId, req.params.id);
  return res.json({ success: true, message: "Soal dikembalikan ke bank." });
};
