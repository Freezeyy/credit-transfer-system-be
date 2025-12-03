const express = require('express');

const router = express.Router();
const c = require('../controllers');
const m = require('../middleware');

router.get('/role', c.role.index);
router.get('/activitylog', m.requireAdminOrUser, c.activitylog.index);

router.get('/users', m.requireAdminOrUser, c.user.index);
router.post('/user/:UserId', c.userUpdate.update);
router.get('/appointments/mine', c.appointment.mine);
router.post('/appointments', c.appointment.create);
router.patch('/appointments/:id/cancel', c.appointment.cancel);
router.get('/appointments/inbox', c.appointment.inbox);
router.patch('/appointments/:id', c.appointment.updateStatus);
router.post('/program-structures', c.programStructure.create);
router.patch('/program-structures/:id', c.programStructure.update);
router.put('/program-structures/:id/courses', c.programStructure.upsertCourses);
router.get('/program-structures', c.programStructure.list);
router.post('/credit-applications', c.creditApplication.create);
router.get('/credit-applications/mine', c.creditApplication.mine);
router.get('/credit-applications/inbox', c.creditApplication.inbox);
router.patch('/credit-applications/:id', c.creditApplication.updateStatus);
router.get('/credit-applications/summary', c.creditApplication.summary);
router.patch('/credit-applications/:id/draft', c.creditApplication.updateDraft);
// Let's say the route below is very sensitive and we want only authorized users to have access
// router.get('/nationalgps', c.nationalgps.index);
// router.post('/nationalgps', c.nationalgps.saveorupdate);
// router.get('/nationalneb', c.nationalneb.index);
// router.post('/nationalneb', c.nationalneb.saveorupdate);

// router.get('/solution-preset-names', m.requireAdmin, c.solutionpreset.presets);
// router.get('/solution-presets/:preset_name?', m.requireAdmin, c.solutionpreset.index);
// router.post('/solution-preset/:id', m.requireAdmin, c.solutionpreset.update);
// router.delete('/solution-preset/:id', m.requireAdmin, c.solutionpreset.destroy);
// router.post('/solution-preset', m.requireAdmin, c.solutionpreset.create);

module.exports = router;
