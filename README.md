# CollabPro 📝

A real-time collaborative notes application built with the MERN stack (MongoDB, Express, React, Node.js) and Socket.IO.

![CollabPro](https://img.shields.io/badge/Status-Active-success)

## ✨ Features

- **Real-time Collaboration**: See changes from other users instantly.
- **Live Presence**: See who is viewing the note and their cursor position.
- **Authentication**: Secure Login/Register with JWT.
- **Role-Based Access**: Share notes as Viewer or Editor.
- **Version History**: View and restore previous versions of notes.
- **Rich Text**: Markdown support with live preview.
- **Responsive Design**: Works on desktop and mobile.

## 🛠️ Tech Stack

- **Frontend**: React (Vite), JavaScript, Socket.IO Client, Lucide React (Icons).
- **Backend**: Node.js, Express, Socket.IO, JavaScript (CommonJS).
- **Database**: MongoDB (Mongoose).
- **Styling**: Vanilla CSS with CSS Variables (Dark Mode).

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (running locally or Atlas URI)

### 1. Setup Backend

```bash
cd server
npm install
```

Create a `.env` file in the `server` directory:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/collabpro
JWT_SECRET=your_jwt_secret_key
JWT_REFRESH_SECRET=your_refresh_secret_key
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Start the server:

```bash
npm run dev
```

### 2. Setup Frontend

```bash
cd client
npm install
```

Start the React development server:

```bash
npm run dev
```

### 3. Usage

1. Open http://localhost:5173
2. Register a new account.
3. Create a note and start writing!
4. Open the same note in an Incognito window (logging in as a different user) to test real-time collaboration.

## 📄 License

This project is open source.
