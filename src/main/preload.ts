import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Candidate APIs
  candidate: {
    create: (data: any) => ipcRenderer.invoke('candidate:create', data),
    getAll: () => ipcRenderer.invoke('candidate:getAll'),
    getById: (id: string) => ipcRenderer.invoke('candidate:getById', id),
    update: (id: string, data: any) => ipcRenderer.invoke('candidate:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('candidate:delete', id),
    getApplicationsForUser: (userId: string) => ipcRenderer.invoke('candidate:getApplicationsForUser', userId),
    extendOffer: (candidateId: string) => ipcRenderer.invoke('candidate:extendOffer', candidateId),
    acceptOffer: (candidateId: string) => ipcRenderer.invoke('candidate:acceptOffer', candidateId),
    declineOffer: (candidateId: string) => ipcRenderer.invoke('candidate:declineOffer', candidateId),
  },

  // Resume APIs
  resume: {
    selectFile: () => ipcRenderer.invoke('file:selectResume'),
    upload: (filePath: string, candidateId: string) => 
      ipcRenderer.invoke('resume:upload', filePath, candidateId),
    analyze: (candidateId: string, jobDescriptionId: string) => 
      ipcRenderer.invoke('resume:analyze', candidateId, jobDescriptionId),
  },

  // Job Description APIs
  jobDescription: {
    create: (data: any) => ipcRenderer.invoke('jobDescription:create', data),
    getAll: () => ipcRenderer.invoke('jobDescription:getAll'),
    getById: (id: string) => ipcRenderer.invoke('jobDescription:getById', id),
    update: (id: string, data: any) => ipcRenderer.invoke('jobDescription:update', id, data),
    delete: (id: string) => ipcRenderer.invoke('jobDescription:delete', id),
  },

  // Skill Gap Analysis APIs
  skillGap: {
    analyze: (candidateId: string, jobDescriptionId: string) => 
      ipcRenderer.invoke('skillGap:analyze', candidateId, jobDescriptionId),
  },

  // Interview APIs (Phase 2)
  interview: {
    create: (candidateId: string, jobDescriptionId: number) => 
      ipcRenderer.invoke('interview:create', candidateId, jobDescriptionId),
    schedule: (candidateId: string, jobDescriptionId: number, scheduledFor?: number, source?: 'auto' | 'manual' | 'batch') =>
      ipcRenderer.invoke('interview:schedule', candidateId, jobDescriptionId, scheduledFor, source),
    getById: (interviewId: number) => 
      ipcRenderer.invoke('interview:getById', interviewId),
    getByCandidate: (candidateId: string) => 
      ipcRenderer.invoke('interview:getByCandidate', candidateId),
    start: (interviewId: number) => 
      ipcRenderer.invoke('interview:start', interviewId),
    saveAnswer: (interviewId: number, answer: any) => 
      ipcRenderer.invoke('interview:saveAnswer', interviewId, answer),
    complete: (interviewId: number) => 
      ipcRenderer.invoke('interview:complete', interviewId),
    analyzeTranscript: (transcript: string, question: any, duration: number) => 
      ipcRenderer.invoke('interview:analyzeTranscript', transcript, question, duration),
    getAll: () => ipcRenderer.invoke('interview:getAll'),
    createBulk: (candidateIds: string[], jobDescriptionId: number, scheduledFor?: number) =>
      ipcRenderer.invoke('interview:createBulk', candidateIds, jobDescriptionId, scheduledFor),
  },

  // Seed data APIs
  seed: {
    jobDescriptions: () => ipcRenderer.invoke('seed:jobDescriptions'),
  },

  // Authentication APIs
  auth: {
    login: (username: string, password: string) => 
      ipcRenderer.invoke('auth:login', username, password),
    register: (username: string, email: string, password: string, role: string, fullName?: string) => 
      ipcRenderer.invoke('auth:register', username, email, password, role, fullName),
    resetPassword: (username: string, email: string, newPassword: string) =>
      ipcRenderer.invoke('auth:resetPassword', username, email, newPassword),
    getUserById: (userId: string) => 
      ipcRenderer.invoke('auth:getUserById', userId),
    getUserByUsername: (username: string) => 
      ipcRenderer.invoke('auth:getUserByUsername', username),
  },

  // Settings APIs
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: any) => ipcRenderer.invoke('settings:set', key, value),
  },

  // Export APIs
  export: {
    candidateReport: (candidateId: string) => ipcRenderer.invoke('export:candidateReport', candidateId),
  },
});
