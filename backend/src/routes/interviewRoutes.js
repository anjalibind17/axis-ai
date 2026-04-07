const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const controller = require("../controllers/interviewController");

router.use(auth);

router.post("/start", controller.startInterview);
router.post("/:sessionId/next-question", controller.getNextQuestion);
router.post("/:sessionId/answer", controller.submitAnswer);

router.get("/sessions", controller.getSessions);
router.get("/sessions/:sessionId", controller.getSessionById);
router.get("/report/:sessionId", controller.getReport);

router.delete("/sessions/:sessionId", controller.deleteSession);

router.get("/history", controller.getHistory);
router.post("/answer", controller.submitAnswer);
router.delete("/:sessionId", controller.deleteSession);

module.exports = router;
