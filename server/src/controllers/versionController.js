const Version = require('../models/Version');
const Note = require('../models/Note');

// @desc    Get version history for a note
// @route   GET /api/notes/:id/versions
const getVersions = async (req, res) => {
    try {
        const noteId = req.params.id;

        const versions = await Version.find({ note: noteId })
            .populate('editedBy', 'name avatar')
            .sort({ createdAt: -1 })
            .limit(50);

        res.json({ versions });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// @desc    Get single version
// @route   GET /api/notes/:id/versions/:versionId
const getVersion = async (req, res) => {
    try {
        const { versionId } = req.params;

        const version = await Version.findById(versionId)
            .populate('editedBy', 'name avatar');

        if (!version) {
            return res.status(404).json({ message: 'Version not found' });
        }

        res.json({ version });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// @desc    Restore a version
// @route   POST /api/notes/:id/versions/:versionId/restore
const restoreVersion = async (req, res) => {
    try {
        const { id: noteId, versionId } = req.params;

        const version = await Version.findById(versionId);
        if (!version) {
            return res.status(404).json({ message: 'Version not found' });
        }

        const note = await Note.findById(noteId);
        if (!note) {
            return res.status(404).json({ message: 'Note not found' });
        }

        // Save current state as a new version before restoring
        await Version.create({
            note: note._id,
            title: note.title,
            content: note.content,
            editedBy: req.userId,
        });

        // Restore the old version
        note.title = version.title;
        note.content = version.content;
        note.lastEditedBy = req.userId;
        note.lastEditedAt = new Date();

        await note.save();

        await note.populate('owner', 'name email avatar');
        await note.populate('lastEditedBy', 'name avatar');

        res.json({
            message: 'Version restored successfully',
            note,
        });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

module.exports = {
    getVersions,
    getVersion,
    restoreVersion
};
