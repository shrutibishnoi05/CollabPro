const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;

const initializeSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: "*", // Allow any origin for socket
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    // Socket authentication middleware
    io.use((socket, next) => {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(new Error('Authentication required'));
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.userId;
            socket.userName = decoded.name;
            next();
        } catch (error) {
            return next(new Error('Invalid token'));
        }
    });

    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error('Socket.IO not initialized');
    }
    return io;
};

module.exports = { initializeSocket, getIO };
