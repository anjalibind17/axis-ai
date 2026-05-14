const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const controller = require("../controllers/mockInterviewController");
const upload = require("../middleware/uploadMiddleware");

router.use(auth);

router.post("/start", upload.single("resume"), controller.start);
router.post("/answer", controller.answer);
router.post("/next-question", controller.nextQuestion);
router.post("/end", controller.end);
router.get("/report/:sessionId", controller.report);
router.get("/history", controller.history);
router.delete("/:sessionId", controller.deleteSession);

module.exports = router;
