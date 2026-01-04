import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notesAPI } from '../api/notes';
import {
    Plus,
    Search,
    FileText,
    Clock,
    Users,
    LogOut,
    Trash2,
    MoreVertical,
    Sparkles
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import './Dashboard.css';

const Dashboard = () => {
    const [notes, setNotes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [showMenu, setShowMenu] = useState(null);
    const [creatingNote, setCreatingNote] = useState(false);
    const [error, setError] = useState(null); // New state

    const { user, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        fetchNotes();
    }, []);

    const fetchNotes = async () => {
        try {
            setError(null);
            const response = await notesAPI.getNotes();
            setNotes(response.notes || []);
        } catch (error) {
            console.error('Failed to fetch notes:', error);
            setError('Failed to load notes. Please try refreshing.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateNote = async () => {
        setCreatingNote(true);
        setError(null);
        try {
            const response = await notesAPI.createNote({ title: 'Untitled Note' });
            navigate(`/notes/${response.note._id}`);
        } catch (error) {
            console.error('Failed to create note:', error);
            setError(error.response?.data?.message || 'Failed to create note. Please try again.');
        } finally {
            setCreatingNote(false);
        }
    };

    const handleDeleteNote = async (noteId) => {
        if (!confirm('Are you sure you want to delete this note?')) return;

        try {
            await notesAPI.deleteNote(noteId);
            setNotes((prev) => prev.filter((n) => n._id !== noteId));
        } catch (error) {
            console.error('Failed to delete note:', error);
            setError('Failed to delete note.');
        }
        setShowMenu(null);
    };

    const filteredNotes = notes.filter((note) =>
        note.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const ownedNotes = filteredNotes.filter((n) => n.owner?._id === user?._id || n.owner === user?._id);
    const sharedNotes = filteredNotes.filter((n) => n.owner?._id !== user?._id && n.owner !== user?._id);

    return (
        <div className="dashboard">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="logo">
                        <Sparkles size={24} />
                        <span>CollabPro</span>
                    </div>
                </div>

                <button
                    className="btn btn-primary new-note-btn"
                    onClick={handleCreateNote}
                    disabled={creatingNote}
                >
                    {creatingNote ? <span className="spinner spinner-sm"></span> : <Plus size={18} />}
                    New Note
                </button>

                <div className="sidebar-search">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Search notes..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="search-input"
                    />
                </div>

                <nav className="sidebar-nav">
                    <div className="nav-section">
                        <h3 className="nav-title">My Notes</h3>
                        <span className="nav-count">{ownedNotes.length}</span>
                    </div>
                    <div className="nav-section">
                        <h3 className="nav-title">Shared with me</h3>
                        <span className="nav-count">{sharedNotes.length}</span>
                    </div>
                </nav>

                <div className="sidebar-footer">
                    <div className="user-info">
                        <img
                            src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=7C3AED&color=fff`}
                            alt={user?.name}
                            className="avatar"
                        />
                        <div className="user-details">
                            <span className="user-name">{user?.name}</span>
                            <span className="user-email">{user?.email}</span>
                        </div>
                    </div>
                    <button className="btn btn-ghost btn-icon" onClick={logout} title="Logout">
                        <LogOut size={18} />
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <header className="content-header">
                    <h1>All Notes</h1>
                    <p className="note-count">{filteredNotes.length} notes</p>
                </header>

                {error && (
                    <div className="alert alert-error" style={{ marginBottom: '20px' }}>
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="loading-state">
                        <span className="spinner spinner-lg"></span>
                    </div>
                ) : filteredNotes.length === 0 ? (
                    <div className="empty-state">
                        <FileText size={64} strokeWidth={1} />
                        <h2>No notes yet</h2>
                        <p>Create your first note to get started</p>
                        <button
                            className="btn btn-primary"
                            onClick={handleCreateNote}
                            disabled={creatingNote}
                        >
                            <Plus size={18} />
                            Create Note
                        </button>
                    </div>
                ) : (
                    <>
                        {ownedNotes.length > 0 && (
                            <section className="notes-section">
                                <h2 className="section-title">My Notes</h2>
                                <div className="notes-grid">
                                    {ownedNotes.map((note) => (
                                        <NoteCard
                                            key={note._id}
                                            note={note}
                                            showMenu={showMenu === note._id}
                                            onToggleMenu={() => setShowMenu(showMenu === note._id ? null : note._id)}
                                            onDelete={() => handleDeleteNote(note._id)}
                                            onClick={() => navigate(`/notes/${note._id}`)}
                                        />
                                    ))}
                                </div>
                            </section>
                        )}

                        {sharedNotes.length > 0 && (
                            <section className="notes-section">
                                <h2 className="section-title">Shared with me</h2>
                                <div className="notes-grid">
                                    {sharedNotes.map((note) => (
                                        <NoteCard
                                            key={note._id}
                                            note={note}
                                            showMenu={showMenu === note._id}
                                            onToggleMenu={() => setShowMenu(showMenu === note._id ? null : note._id)}
                                            onDelete={() => handleDeleteNote(note._id)}
                                            onClick={() => navigate(`/notes/${note._id}`)}
                                            isShared
                                        />
                                    ))}
                                </div>
                            </section>
                        )}
                    </>
                )}
            </main>
        </div>
    );
};

const NoteCard = ({ note, showMenu, onToggleMenu, onDelete, onClick, isShared }) => {
    const preview = note.content?.slice(0, 150) || 'No content yet...';

    return (
        <div className="note-card" onClick={onClick}>
            <div className="note-card-header">
                <h3 className="note-title">{note.title || 'Untitled'}</h3>
                <button
                    className="btn btn-ghost btn-icon note-menu-btn"
                    onClick={(e) => { e.stopPropagation(); onToggleMenu(); }}
                >
                    <MoreVertical size={16} />
                </button>

                {showMenu && (
                    <div className="note-menu" onClick={(e) => e.stopPropagation()}>
                        <button className="menu-item danger" onClick={onDelete}>
                            <Trash2 size={14} />
                            Delete
                        </button>
                    </div>
                )}
            </div>

            <p className="note-preview">{preview}</p>

            <div className="note-card-footer">
                <div className="note-meta">
                    <Clock size={14} />
                    <span>{formatDistanceToNow(new Date(note.updatedAt || note.createdAt), { addSuffix: true })}</span>
                </div>

                {(isShared || note.collaborators?.length > 0) && (
                    <div className="note-collaborators">
                        <Users size={14} />
                        <span>{note.collaborators?.length || 0}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
