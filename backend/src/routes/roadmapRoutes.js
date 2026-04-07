const router = require('express').Router();
const auth = require('../middleware/authMiddleware');
const controller = require('../controllers/roadmapController');

router.use(auth);

router.post('/generate', controller.generateRoadmap);
router.get('/', controller.getRoadmaps);
router.get('/:id', controller.getRoadmap);
router.patch('/toggle-phase', controller.togglePhase);
router.patch('/toggle-task', controller.toggleTask);
router.delete('/:id', controller.deleteRoadmap);

module.exports = router;
