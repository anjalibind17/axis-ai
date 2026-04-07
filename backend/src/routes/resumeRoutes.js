const express = require("express");
const router = express.Router();
const multer = require("multer");
const auth = require("../middleware/authMiddleware");
const { analyzeResume, getResumeReports, deleteResumeReport } = require("../controllers/resumeController");

const allowedMimeTypes = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const allowedExtensions = [".pdf", ".txt", ".docx"];

const upload = multer({
  dest: "uploads/",
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const lowerName = file.originalname.toLowerCase();
    const hasAllowedExtension = allowedExtensions.some((ext) =>
      lowerName.endsWith(ext)
    );

    if (allowedMimeTypes.has(file.mimetype) || hasAllowedExtension) {
      return cb(null, true);
    }

    const error = new Error("Only PDF, DOCX, and TXT resume files are allowed.");
    error.statusCode = 400;
    cb(error);
  },
});

router.use(auth);
router.get("/reports", getResumeReports);
router.post("/reports", upload.single("resume"), analyzeResume);
router.delete("/reports/:id", deleteResumeReport);

module.exports = router;
