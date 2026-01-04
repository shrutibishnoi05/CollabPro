const mongoose = require('mongoose');

const collaboratorSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        role: {
            type: String,
            enum: ['viewer', 'editor'],
            default: 'viewer',
        },
        addedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false }
);

const noteSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            maxlength: [200, 'Title cannot exceed 200 characters'],
            default: 'Untitled Note',
        },
        content: {
            type: String,
            default: '',
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        collaborators: {
            type: [collaboratorSchema],
            default: [],
        },
        isPublic: {
            type: Boolean,
            default: false,
        },
        lastEditedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        lastEditedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

// Index for faster queries
noteSchema.index({ owner: 1 });
noteSchema.index({ 'collaborators.user': 1 });

// Update lastEditedAt on content change
noteSchema.pre('save', function (next) {
    if (this.isModified('content')) {
        this.lastEditedAt = new Date();
    }
    next();
});

const Note = mongoose.model('Note', noteSchema);

module.exports = Note;
