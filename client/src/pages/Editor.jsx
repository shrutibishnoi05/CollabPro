import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { notesAPI } from '../api/notes';
import ReactMarkdown from 'react-markdown';
import {
    ArrowLeft,
    Save,
    Users,
    History,
    Share2,
    Eye,
    Edit3,
    Check,
    Wifi,
    WifiOff,
    Clock
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import ShareModal from '../components/ShareModal';
import VersionHistory from '../components/VersionHistory';
import './Editor.css';

const Editor = () => {
    const { id: noteId } = useParams();
    const navigate = useNavigate();
    const { socket, connected } = useSocket();
    const { user } = useAuth();

    const [note, setNote] = useState(null);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [lastSaved, setLastSaved] = useState(null);
    const [activeUsers, setActiveUsers] = useState([]);
    const [showPreview, setShowPreview] = useState(false);
    const [showShareModal, setShowShareModal] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [canEdit, setCanEdit] = useState(false);

    const textareaRef = useRef(null);
    const saveTimeoutRef = useRef(null);
    const lastContentRef = useRef('');

    // Fetch note on mount
    useEffect(() => {
        const fetchNote = async () => {
            try {
                const response = await notesAPI.getNote(noteId);
                setNote(response.note);
                setTitle(response.note.title);
                setContent(response.note.content || '');
                lastContentRef.current = response.note.content || '';
                setCanEdit(response.userRole === 'owner' || response.userRole === 'editor');
            } catch (error) {
                console.error('Failed to fetch note:', error);
                navigate('/dashboard');
            } finally {
                setLoading(false);
            }
        };
        fetchNote();
    }, [noteId, navigate]);

    // Socket connection for real-time collaboration
    useEffect(() => {
        if (!socket || !noteId || loading) return;

        // Join the note room
        socket.emit('join-note', noteId);

        // Listen for room state (initial state when joining)
        socket.on('room-state', (data) => {
            if (data.content && data.content !== content) {
                setContent(data.content);
                lastContentRef.current = data.content;
            }
            setActiveUsers(data.users || []);
        });

        // Listen for content updates from other users
        socket.on('content-updated', (data) => {
            if (data.userId !== user?._id) {
                setContent(data.content);
                lastContentRef.current = data.content;
            }
        });

        // Listen for new users joining
        socket.on('user-joined', (userData) => {
            setActiveUsers((prev) => {
                if (prev.find(u => u.userId === userData.userId)) return prev;
                return [...prev, userData];
            });
        });

        // Listen for users leaving
        socket.on('user-left', (data) => {
            setActiveUsers((prev) => prev.filter(u => u.userId !== data.userId));
        });

        // Listen for save confirmations
        socket.on('save-success', (data) => {
            setSaving(false);
            setLastSaved(new Date(data.savedAt));
        });

        // Listen for note saved by others
        socket.on('note-saved', (data) => {
            setLastSaved(new Date(data.savedAt));
        });

        return () => {
            socket.emit('leave-note', noteId);
            socket.off('room-state');
            socket.off('content-updated');
            socket.off('user-joined');
            socket.off('user-left');
            socket.off('save-success');
            socket.off('note-saved');
        };
    }, [socket, noteId, loading, user?._id]);

    // Auto-save functionality
    const saveNote = useCallback(async () => {
        if (!socket || !canEdit) return;

        setSaving(true);
        socket.emit('save-note', {
            noteId,
            title,
            content,
        });
    }, [socket, noteId, title, content, canEdit]);

    // Handle content change with debounced auto-save
    const handleContentChange = (e) => {
        const newContent = e.target.value;
        setContent(newContent);

        // Emit content update to other users
        if (socket && connected) {
            socket.emit('content-update', {
                noteId,
                content: newContent,
            });
        }

        // Debounce auto-save
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }
        saveTimeoutRef.current = setTimeout(() => {
            if (newContent !== lastContentRef.current) {
                saveNote();
                lastContentRef.current = newContent;
            }
        }, 2000);
    };

    // Handle title change
    const handleTitleChange = (e) => {
        setTitle(e.target.value);
    };

    // Manual save
    const handleSave = () => {
        saveNote();
        lastContentRef.current = content;
    };

    // Keyboard shortcut for save
    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                handleSave();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [content, title]);

    if (loading) {
        return (
            <div className="editor-loading">
                <span className="spinner spinner-lg"></span>
            </div>
        );
    }

    return (
        <div className="editor-page">
            {/* Top Bar */}
            <header className="editor-header">
                <div className="header-left">
                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => navigate('/dashboard')}
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <input
                        type="text"
                        className="title-input"
                        value={title}
                        onChange={handleTitleChange}
                        placeholder="Untitled Note"
                        disabled={!canEdit}
                    />
                </div>

                <div className="header-center">
                    <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
                        {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
                        <span>{connected ? 'Connected' : 'Offline'}</span>
                    </div>

                    {lastSaved && (
                        <div className="save-status">
                            {saving ? (
                                <>
                                    <span className="spinner spinner-sm"></span>
                                    <span>Saving...</span>
                                </>
                            ) : (
                                <>
                                    <Check size={14} className="text-success" />
                                    <span>Saved {formatDistanceToNow(lastSaved, { addSuffix: true })}</span>
                                </>
                            )}
                        </div>
                    )}
                </div>

                <div className="header-right">
                    {/* Active Users */}
                    {activeUsers.length > 0 && (
                        <div className="active-users">
                            {activeUsers.slice(0, 3).map((u, i) => (
                                <div
                                    key={u.userId}
                                    className="user-avatar"
                                    style={{
                                        backgroundColor: u.color,
                                        zIndex: activeUsers.length - i
                                    }}
                                    title={u.userName}
                                >
                                    {u.userName?.charAt(0).toUpperCase()}
                                </div>
                            ))}
                            {activeUsers.length > 3 && (
                                <div className="user-avatar more">
                                    +{activeUsers.length - 3}
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        className={`btn btn-ghost btn-icon ${showPreview ? 'active' : ''}`}
                        onClick={() => setShowPreview(!showPreview)}
                        title={showPreview ? 'Edit Mode' : 'Preview Mode'}
                    >
                        {showPreview ? <Edit3 size={18} /> : <Eye size={18} />}
                    </button>

                    <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => setShowHistory(true)}
                        title="Version History"
                    >
                        <History size={18} />
                    </button>

                    {canEdit && (
                        <button
                            className="btn btn-ghost btn-icon"
                            onClick={() => setShowShareModal(true)}
                            title="Share Note"
                        >
                            <Share2 size={18} />
                        </button>
                    )}

                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleSave}
                        disabled={saving || !canEdit}
                    >
                        <Save size={16} />
                        Save
                    </button>
                </div>
            </header>

            {/* Editor Content */}
            <div className="editor-content">
                {showPreview ? (
                    <div className="preview-pane">
                        <div className="markdown-content">
                            <ReactMarkdown>{content || '*No content yet...*'}</ReactMarkdown>
                        </div>
                    </div>
                ) : (
                    <div className="editor-pane">
                        <textarea
                            ref={textareaRef}
                            className="editor-textarea"
                            value={content}
                            onChange={handleContentChange}
                            placeholder="Start typing your note... (Supports Markdown)"
                            disabled={!canEdit}
                        />
                    </div>
                )}
            </div>

            {/* Role Badge */}
            {!canEdit && (
                <div className="viewer-badge">
                    <Eye size={14} />
                    <span>View Only</span>
                </div>
            )}

            {/* Modals */}
            {showShareModal && (
                <ShareModal
                    noteId={noteId}
                    note={note}
                    onClose={() => setShowShareModal(false)}
                    onUpdate={(updatedNote) => setNote(updatedNote)}
                />
            )}

            {showHistory && (
                <VersionHistory
                    noteId={noteId}
                    onClose={() => setShowHistory(false)}
                    onRestore={(restoredContent) => {
                        setContent(restoredContent);
                        handleSave();
                    }}
                />
            )}
        </div>
    );
};

export default Editor;
