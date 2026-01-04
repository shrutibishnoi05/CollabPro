import { useState } from 'react';
import { notesAPI } from '../api/notes';
import { X, Mail, UserPlus, Trash2, Crown, Edit3, Eye } from 'lucide-react';
import './Components.css';

const ShareModal = ({ noteId, note, onClose, onUpdate }) => {
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('viewer');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleShare = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            const response = await notesAPI.shareNote(noteId, { email, role });
            onUpdate(response.note);
            setSuccess(`Invited ${email} as ${role}`);
            setEmail('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to share note');
        } finally {
            setLoading(false);
        }
    };

    const handleRemoveCollaborator = async (collaboratorId) => {
        try {
            const response = await notesAPI.removeCollaborator(noteId, collaboratorId);
            onUpdate(response.note);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to remove collaborator');
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Share Note</h2>
                    <button className="btn btn-ghost btn-icon" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                <div className="modal-body">
                    {error && <div className="alert alert-error">{error}</div>}
                    {success && <div className="alert alert-success">{success}</div>}

                    <form onSubmit={handleShare} className="share-form">
                        <div className="share-input-group">
                            <div className="input-with-icon">
                                <Mail size={18} className="input-icon" />
                                <input
                                    type="email"
                                    className="input"
                                    placeholder="Enter email address"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <select
                                className="input role-select"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                            >
                                <option value="viewer">Viewer</option>
                                <option value="editor">Editor</option>
                            </select>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                            >
                                {loading ? <span className="spinner spinner-sm"></span> : <UserPlus size={18} />}
                            </button>
                        </div>
                    </form>

                    <div className="collaborators-section">
                        <h3 className="section-label">People with access</h3>

                        {/* Owner */}
                        <div className="collaborator-item">
                            <div className="collaborator-info">
                                <img
                                    src={note.owner?.avatar || `https://ui-avatars.com/api/?name=${note.owner?.name || 'O'}&background=7C3AED&color=fff`}
                                    alt={note.owner?.name}
                                    className="avatar avatar-sm"
                                />
                                <div className="collaborator-details">
                                    <span className="collaborator-name">{note.owner?.name}</span>
                                    <span className="collaborator-email">{note.owner?.email}</span>
                                </div>
                            </div>
                            <div className="collaborator-role owner">
                                <Crown size={14} />
                                Owner
                            </div>
                        </div>

                        {/* Collaborators */}
                        {note.collaborators?.map((collab) => (
                            <div key={collab.user?._id || collab.user} className="collaborator-item">
                                <div className="collaborator-info">
                                    <img
                                        src={collab.user?.avatar || `https://ui-avatars.com/api/?name=${collab.user?.name || 'U'}&background=7C3AED&color=fff`}
                                        alt={collab.user?.name}
                                        className="avatar avatar-sm"
                                    />
                                    <div className="collaborator-details">
                                        <span className="collaborator-name">{collab.user?.name || 'Unknown'}</span>
                                        <span className="collaborator-email">{collab.user?.email}</span>
                                    </div>
                                </div>
                                <div className="collaborator-actions">
                                    <span className={`role-badge ${collab.role}`}>
                                        {collab.role === 'editor' ? <Edit3 size={12} /> : <Eye size={12} />}
                                        {collab.role}
                                    </span>
                                    <button
                                        className="btn btn-ghost btn-icon btn-sm"
                                        onClick={() => handleRemoveCollaborator(collab.user?._id || collab.user)}
                                        title="Remove"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {(!note.collaborators || note.collaborators.length === 0) && (
                            <p className="no-collaborators">No collaborators yet. Invite someone!</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ShareModal;
