const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const controller = require("../controllers/chatController");

router.use(auth);
router.post("/sessions", controller.createSession);
router.get("/sessions", controller.getSessions);
router.get("/sessions/:id", controller.getSession);
router.post("/message", controller.sendMessage);
router.delete("/sessions/:id", controller.deleteSession);

module.exports = router;
