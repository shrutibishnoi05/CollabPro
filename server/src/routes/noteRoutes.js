const { Router } = require('express');
const { body } = require('express-validator');
const {
    getNotes,
    createNote,
    getNote,
    updateNote,
    deleteNote,
    shareNote,
    removeCollaborator,
} = require('../controllers/noteController');
const { protect } = require('../middleware/auth');
const { checkNoteAccess } = require('../middleware/roleCheck');

const router = Router();

// All routes require authentication
router.use(protect);

// Get all notes & Create note
router.route('/')
    .get(getNotes)
    .post(
        body('title').optional().trim().isLength({ max: 200 }),
        createNote
    );

// Single note operations
router.route('/:id')
    .get(checkNoteAccess('viewer'), getNote)
    .put(checkNoteAccess('editor'), updateNote)
    .delete(checkNoteAccess('editor'), deleteNote);

// Share note
router.post(
    '/:id/share',
    checkNoteAccess('editor'),
    body('email').trim().isEmail().withMessage('Valid email required'),
    body('role').optional().isIn(['viewer', 'editor']),
    shareNote
);

// Remove collaborator
router.delete(
    '/:id/collaborators/:collaboratorId',
    checkNoteAccess('editor'),
    removeCollaborator
);

module.exports = router;
