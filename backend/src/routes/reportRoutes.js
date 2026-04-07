const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const controller = require('../controllers/reportController');

router.use(auth);
router.get('/summary', controller.summary);

module.exports = router;