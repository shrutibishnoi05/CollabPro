import api from './axios';

export const notesAPI = {
    getNotes: async () => {
        const response = await api.get('/notes');
        return response.data;
    },

    getNote: async (id) => {
        const response = await api.get(`/notes/${id}`);
        return response.data;
    },

    createNote: async (data) => {
        const response = await api.post('/notes', data);
        return response.data;
    },

    updateNote: async (id, data) => {
        const response = await api.put(`/notes/${id}`, data);
        return response.data;
    },

    deleteNote: async (id) => {
        const response = await api.delete(`/notes/${id}`);
        return response.data;
    },

    shareNote: async (id, data) => {
        const response = await api.post(`/notes/${id}/share`, data);
        return response.data;
    },

    removeCollaborator: async (noteId, collaboratorId) => {
        const response = await api.delete(`/notes/${noteId}/collaborators/${collaboratorId}`);
        return response.data;
    },

    getVersions: async (noteId) => {
        const response = await api.get(`/notes/${noteId}/versions`);
        return response.data;
    },

    getVersion: async (noteId, versionId) => {
        const response = await api.get(`/notes/${noteId}/versions/${versionId}`);
        return response.data;
    },

    restoreVersion: async (noteId, versionId) => {
        const response = await api.post(`/notes/${noteId}/versions/${versionId}/restore`);
        return response.data;
    },
};
