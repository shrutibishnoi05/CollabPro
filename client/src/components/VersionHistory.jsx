import { useState, useEffect } from 'react';
import { notesAPI } from '../api/notes';
import { X, History, RotateCcw, Clock, User } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import './Components.css';

const VersionHistory = ({ noteId, onClose, onRestore }) => {
    const [versions, setVersions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedVersion, setSelectedVersion] = useState(null);
    const [restoring, setRestoring] = useState(false);

    useEffect(() => {
        const fetchVersions = async () => {
            try {
                const response = await notesAPI.getVersions(noteId);
                setVersions(response.versions || []);
            } catch (error) {
                console.error('Failed to fetch versions:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchVersions();
    }, [noteId]);

    const handleRestore = async (version) => {
        setRestoring(true);
        try {
            await notesAPI.restoreVersion(noteId, version._id);
            onRestore(version.content);
            onClose();
        } catch (error) {
            console.error('Failed to restore version:', error);
        } finally {
            setRestoring(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal version-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div className="modal-title-group">
                        <History size={20} />
                        <h2 className="modal-title">Version History</h2>
                    </div>
                    <button className="btn btn-ghost btn-icon" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                <div className="modal-body version-body">
                    {loading ? (
                        <div className="version-loading">
                            <span className="spinner"></span>
                        </div>
                    ) : versions.length === 0 ? (
                        <div className="empty-versions">
                            <History size={48} strokeWidth={1} />
                            <p>No version history yet</p>
                            <span className="text-muted">Versions are created when you save changes</span>
                        </div>
                    ) : (
                        <div className="versions-container">
                            <div className="versions-list">
                                {versions.map((version, index) => (
                                    <div
                                        key={version._id}
                                        className={`version-item ${selectedVersion?._id === version._id ? 'selected' : ''}`}
                                        onClick={() => setSelectedVersion(version)}
                                    >
                                        <div className="version-marker">
                                            <div className="marker-dot"></div>
                                            {index < versions.length - 1 && <div className="marker-line"></div>}
                                        </div>
                                        <div className="version-content">
                                            <div className="version-header">
                                                <span className="version-title">{version.title || 'Untitled'}</span>
                                                <span className="version-time">
                                                    {formatDistanceToNow(new Date(version.createdAt), { addSuffix: true })}
                                                </span>
                                            </div>
                                            <div className="version-meta">
                                                <User size={12} />
                                                <span>{version.editedBy?.name || 'Unknown'}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {selectedVersion && (
                                <div className="version-preview">
                                    <div className="preview-header">
                                        <h3>{selectedVersion.title}</h3>
                                        <div className="preview-meta">
                                            <Clock size={14} />
                                            <span>{format(new Date(selectedVersion.createdAt), 'PPpp')}</span>
                                        </div>
                                    </div>
                                    <div className="preview-content">
                                        <pre>{selectedVersion.content || 'No content'}</pre>
                                    </div>
                                    <div className="preview-actions">
                                        <button
                                            className="btn btn-primary"
                                            onClick={() => handleRestore(selectedVersion)}
                                            disabled={restoring}
                                        >
                                            {restoring ? (
                                                <span className="spinner spinner-sm"></span>
                                            ) : (
                                                <RotateCcw size={16} />
                                            )}
                                            Restore this version
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default VersionHistory;
