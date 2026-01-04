const { Router } = require('express');
const {
    getVersions,
    getVersion,
    restoreVersion,
} = require('../controllers/versionController');
const { protect } = require('../middleware/auth');
const { checkNoteAccess } = require('../middleware/roleCheck');

const router = Router();

// All routes require authentication
router.use(protect);

// Get version history
router.get('/:id/versions', checkNoteAccess('viewer'), getVersions);

// Get single version
router.get('/:id/versions/:versionId', checkNoteAccess('viewer'), getVersion);

// Restore version (requires editor access)
router.post('/:id/versions/:versionId/restore', checkNoteAccess('editor'), restoreVersion);

module.exports = router;
