const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const controller = require('../controllers/authController');

router.post('/signup', controller.signup);
router.post('/login', controller.login);
router.get('/me', auth, controller.me);
router.patch('/profile', auth, controller.updateProfile);

module.exports = router;
