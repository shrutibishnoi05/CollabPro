const Note = require('../models/Note');
const Version = require('../models/Version');
const User = require('../models/User');

// @desc    Get all notes for user (owned + collaborated)
// @route   GET /api/notes
const getNotes = async (req, res) => {
    try {
        const userId = req.userId;

        const notes = await Note.find({
            $or: [
                { owner: userId },
                { 'collaborators.user': userId },
            ],
        })
            .populate('owner', 'name email avatar')
            .populate('collaborators.user', 'name email avatar')
            .populate('lastEditedBy', 'name')
            .sort({ updatedAt: -1 });

        res.json({ notes });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// @desc    Create new note
// @route   POST /api/notes
const createNote = async (req, res) => {
    try {
        const { title, content } = req.body;

        const note = await Note.create({
            title: title || 'Untitled Note',
            content: content || '',
            owner: req.userId,
            lastEditedBy: req.userId,
        });

        await note.populate('owner', 'name email avatar');

        res.status(201).json({ note });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// @desc    Get single note
// @route   GET /api/notes/:id
const getNote = async (req, res) => {
    try {
        const note = req.note;

        await note.populate('owner', 'name email avatar');
        await note.populate('collaborators.user', 'name email avatar');
        await note.populate('lastEditedBy', 'name avatar');

        res.json({
            note,
            userRole: req.userRole,
        });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// @desc    Update note
// @route   PUT /api/notes/:id
const updateNote = async (req, res) => {
    try {
        const { title, content, isPublic } = req.body;
        const note = req.note;

        // Save version before updating (if content changed)
        if (content !== undefined && content !== note.content) {
            await Version.create({
                note: note._id,
                title: note.title,
                content: note.content,
                editedBy: req.userId,
            });
        }

        // Update note
        if (title !== undefined) note.title = title;
        if (content !== undefined) note.content = content;
        if (isPublic !== undefined) note.isPublic = isPublic;
        note.lastEditedBy = req.userId;
        note.lastEditedAt = new Date();

        await note.save();

        await note.populate('owner', 'name email avatar');
        await note.populate('collaborators.user', 'name email avatar');
        await note.populate('lastEditedBy', 'name avatar');

        res.json({ note });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// @desc    Delete note
// @route   DELETE /api/notes/:id
const deleteNote = async (req, res) => {
    try {
        const note = req.note;

        // Only owner can delete
        if (note.owner.toString() !== req.userId) {
            return res.status(403).json({ message: 'Only the owner can delete this note' });
        }

        // Delete all versions
        await Version.deleteMany({ note: note._id });

        // Delete note
        await Note.findByIdAndDelete(note._id);

        res.json({ message: 'Note deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// @desc    Share note with user
// @route   POST /api/notes/:id/share
const shareNote = async (req, res) => {
    try {
        const { email, role } = req.body;
        const note = req.note;

        // Only owner can share
        if (note.owner.toString() !== req.userId) {
            return res.status(403).json({ message: 'Only the owner can share this note' });
        }

        // Find user to share with
        const userToShare = await User.findOne({ email: email.toLowerCase() });
        if (!userToShare) {
            return res.status(404).json({ message: 'User not found with this email' });
        }

        // Can't share with yourself
        if (userToShare._id.toString() === req.userId) {
            return res.status(400).json({ message: 'Cannot share with yourself' });
        }

        // Check if already a collaborator
        const existingCollaborator = note.collaborators.find(
            (c) => c.user.toString() === userToShare._id.toString()
        );

        if (existingCollaborator) {
            // Update role
            existingCollaborator.role = role || 'viewer';
        } else {
            // Add new collaborator
            note.collaborators.push({
                user: userToShare._id,
                role: role || 'viewer',
                addedAt: new Date(),
            });
        }

        await note.save();
        await note.populate('collaborators.user', 'name email avatar');

        res.json({
            message: `Note shared with ${userToShare.name}`,
            note,
        });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// @desc    Remove collaborator
// @route   DELETE /api/notes/:id/collaborators/:userId
const removeCollaborator = async (req, res) => {
    try {
        const { collaboratorId } = req.params;
        const note = req.note;

        // Only owner can remove collaborators
        if (note.owner.toString() !== req.userId) {
            return res.status(403).json({ message: 'Only the owner can remove collaborators' });
        }

        note.collaborators = note.collaborators.filter(
            (c) => c.user.toString() !== collaboratorId
        );

        await note.save();
        await note.populate('collaborators.user', 'name email avatar');

        res.json({
            message: 'Collaborator removed',
            note,
        });
    } catch (error) {
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

module.exports = {
    getNotes,
    createNote,
    getNote,
    updateNote,
    deleteNote,
    shareNote,
    removeCollaborator
};
