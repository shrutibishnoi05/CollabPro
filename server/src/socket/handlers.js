const Note = require('../models/Note');
const Version = require('../models/Version');

// Store active rooms and their users
const rooms = new Map();

// Color palette for users
const colors = [
    '#7C3AED', '#EC4899', '#F59E0B', '#10B981', '#3B82F6',
    '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316',
];

const getRandomColor = () => {
    return colors[Math.floor(Math.random() * colors.length)];
};

const setupSocketHandlers = (io) => {
    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.userName} (${socket.userId})`);

        // Join a note room for collaboration
        socket.on('join-note', async (noteId) => {
            try {
                // Verify user has access to the note
                const note = await Note.findById(noteId);
                if (!note) {
                    socket.emit('error', { message: 'Note not found' });
                    return;
                }

                const isOwner = note.owner.toString() === socket.userId;
                const isCollaborator = note.collaborators.some(
                    c => c.user.toString() === socket.userId
                );

                if (!isOwner && !isCollaborator && !note.isPublic) {
                    socket.emit('error', { message: 'Access denied' });
                    return;
                }

                // Leave any previous rooms
                const previousRooms = Array.from(socket.rooms).filter(r => r !== socket.id);
                previousRooms.forEach(room => {
                    socket.leave(room);
                    handleUserLeave(socket, room, io);
                });

                // Join the new room
                socket.join(noteId);

                // Initialize room if not exists
                if (!rooms.has(noteId)) {
                    rooms.set(noteId, {
                        users: new Map(),
                        content: note.content,
                    });
                }

                const room = rooms.get(noteId);

                // Add user to room
                const userColor = getRandomColor();
                room.users.set(socket.id, {
                    userId: socket.userId,
                    userName: socket.userName,
                    color: userColor,
                    cursor: null,
                });

                // Notify others in the room
                socket.to(noteId).emit('user-joined', {
                    userId: socket.userId,
                    userName: socket.userName,
                    color: userColor,
                });

                // Send current state to the joining user
                const usersInRoom = Array.from(room.users.values()).filter(
                    u => u.userId !== socket.userId
                );

                socket.emit('room-state', {
                    content: room.content,
                    users: usersInRoom,
                });

                console.log(`${socket.userName} joined note: ${noteId}`);
            } catch (error) {
                console.error('Join note error:', error);
                socket.emit('error', { message: 'Failed to join note' });
            }
        });

        // Leave note room
        socket.on('leave-note', (noteId) => {
            socket.leave(noteId);
            handleUserLeave(socket, noteId, io);
        });

        // Content update
        socket.on('content-update', async (data) => {
            const { noteId, content, cursorPosition } = data;

            const room = rooms.get(noteId);
            if (!room) return;

            // Update room content
            room.content = content;

            // Update user cursor if provided
            const user = room.users.get(socket.id);
            if (user && cursorPosition) {
                user.cursor = cursorPosition;
            }

            // Broadcast to others in the room
            socket.to(noteId).emit('content-updated', {
                content,
                userId: socket.userId,
                userName: socket.userName,
                cursorPosition,
            });
        });

        // Cursor position update
        socket.on('cursor-update', (data) => {
            const { noteId, position } = data;

            const room = rooms.get(noteId);
            if (!room) return;

            const user = room.users.get(socket.id);
            if (user) {
                user.cursor = position;
            }

            socket.to(noteId).emit('cursor-moved', {
                userId: socket.userId,
                userName: socket.userName,
                position,
                color: user ? user.color : null,
            });
        });

        // Save note (auto-save or manual)
        socket.on('save-note', async (data) => {
            const { noteId, title, content } = data;

            try {
                const note = await Note.findById(noteId);
                if (!note) {
                    socket.emit('error', { message: 'Note not found' });
                    return;
                }

                // Create version if content changed significantly
                if (note.content !== content && note.content.length > 0) {
                    await Version.create({
                        note: note._id,
                        title: note.title,
                        content: note.content,
                        editedBy: socket.userId,
                    });
                }

                // Update note
                if (title) note.title = title;
                note.content = content;
                note.lastEditedBy = socket.userId;
                note.lastEditedAt = new Date();
                await note.save();

                // Update room content
                const room = rooms.get(noteId);
                if (room) {
                    room.content = content;
                }

                socket.emit('save-success', { savedAt: new Date() });

                // Notify others
                socket.to(noteId).emit('note-saved', {
                    userId: socket.userId,
                    userName: socket.userName,
                    savedAt: new Date(),
                });
            } catch (error) {
                console.error('Save note error:', error);
                socket.emit('error', { message: 'Failed to save note' });
            }
        });

        // Handle disconnect
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.userName}`);

            // Remove from all rooms
            rooms.forEach((room, noteId) => {
                if (room.users.has(socket.id)) {
                    handleUserLeave(socket, noteId, io);
                }
            });
        });
    });
};

const handleUserLeave = (socket, noteId, io) => {
    const room = rooms.get(noteId);
    if (!room) return;

    room.users.delete(socket.id);

    // Notify others
    io.to(noteId).emit('user-left', {
        userId: socket.userId,
    });

    // Clean up empty rooms
    if (room.users.size === 0) {
        rooms.delete(noteId);
    }

    console.log(`${socket.userName} left note: ${noteId}`);
};

module.exports = { setupSocketHandlers };
