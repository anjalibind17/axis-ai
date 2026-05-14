const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const controller = require("../controllers/interviewController");
const codingController = require("../controllers/codingInterviewController");
const preparationController = require("../controllers/interviewPreparationController");
const upload = require("../middleware/uploadMiddleware");

router.use(auth);

router.get("/preparation/analytics", preparationController.analytics);

router.post("/coding/start", codingController.start);
router.post("/coding/run", codingController.run);
router.post("/coding/submit", codingController.submit);
router.post("/coding/follow-up", codingController.followUp);
router.post("/coding/finish", codingController.finish);
router.get("/coding/history", codingController.history);
router.get("/coding/report/:id", codingController.report);
router.delete("/coding/:id", codingController.deleteSession);

router.post("/setup", upload.single("resume"), controller.setupInterview);
router.post("/session", controller.createSession);
router.post("/start", controller.startInterview);
router.post("/question", controller.getQuestion);
router.post("/next-question", controller.getQuestion);
router.post("/evaluate", controller.evaluate);
router.post("/finish", controller.endSession);
router.post("/end", controller.endSession);
router.post("/session/:sessionId/answer", controller.submitAnswer);
router.post("/session/:sessionId/next-question", controller.getNextQuestion);
router.post("/session/:sessionId/end", controller.endSession);
router.post("/:sessionId/next-question", controller.getNextQuestion);
router.post("/:sessionId/answer", controller.submitAnswer);
router.post("/answer", controller.submitAnswer);

router.get("/sessions", controller.getSessions);
router.get("/sessions/:sessionId", controller.getSessionById);
router.get("/session/:sessionId", controller.getSessionById);
router.get("/report", controller.getLatestReport);
router.get("/report/:sessionId", controller.getReport);

router.delete("/sessions/:sessionId", controller.deleteSession);
router.delete("/session/:sessionId", controller.deleteSession);

router.get("/history", controller.getHistory);
router.delete("/:sessionId", controller.deleteSession);

module.exports = router;
