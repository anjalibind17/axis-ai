const multer = require('multer');
const path = require('path');
const fs = require('fs');

fs.mkdirSync('uploads/', { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, 'uploads/'),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`)
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['.pdf', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (!allowed.includes(ext)) return cb(new Error('Only PDF and DOCX files are allowed'));
  cb(null, true);
};

module.exports = multer({ storage, fileFilter });
