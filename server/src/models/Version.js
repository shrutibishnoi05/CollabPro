const mongoose = require('mongoose');

const versionSchema = new mongoose.Schema(
    {
        note: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Note',
            required: true,
        },
        title: {
            type: String,
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
        editedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Index for faster queries and cleanup
versionSchema.index({ note: 1, createdAt: -1 });

// Limit versions per note (keep last 50)
versionSchema.pre('save', async function (next) {
    const Version = mongoose.model('Version');
    const versions = await Version.find({ note: this.note }).sort({ createdAt: -1 });

    if (versions.length >= 50) {
        // Remove oldest versions beyond the limit
        const versionsToDelete = versions.slice(49);
        await Version.deleteMany({
            _id: { $in: versionsToDelete.map(v => v._id) }
        });
    }

    next();
});

const Version = mongoose.model('Version', versionSchema);

module.exports = Version;
