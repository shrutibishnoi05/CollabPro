const Note = require('../models/Note');

// Check if user has access to note (owner or collaborator)
const checkNoteAccess = (requiredRole = 'viewer') => {
    return async (req, res, next) => {
        try {
            const noteId = req.params.id || req.params.noteId;
            const userId = req.userId;

            if (!noteId) {
                return res.status(400).json({ message: 'Note ID is required' });
            }

            const note = await Note.findById(noteId);

            if (!note) {
                return res.status(404).json({ message: 'Note not found' });
            }

            // Check if user is owner
            if (note.owner.toString() === userId) {
                req.note = note;
                req.userRole = 'owner';
                return next();
            }

            // Check if note is public (for viewing)
            if (note.isPublic && (requiredRole === 'viewer')) {
                req.note = note;
                req.userRole = 'viewer';
                return next();
            }

            // Check if user is a collaborator
            const collaborator = note.collaborators.find(
                c => c.user.toString() === userId
            );

            if (!collaborator) {
                return res.status(403).json({ message: 'Access denied' });
            }

            // Check if collaborator has required role
            if (requiredRole === 'editor' && collaborator.role === 'viewer') {
                return res.status(403).json({ message: 'Editor access required' });
            }

            req.note = note;
            req.userRole = collaborator.role;
            next();
        } catch (error) {
            console.error('Role check error:', error);
            res.status(500).json({ message: 'Server error' });
        }
    };
};

module.exports = { checkNoteAccess };
