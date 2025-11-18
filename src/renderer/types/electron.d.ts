// Type definitions for window.electronAPI
export interface ElectronAPI {
  candidate: {
    create: (data: any) => Promise<any>;
    getAll: () => Promise<any[]>;
    getById: (id: string) => Promise<any>;
    update: (id: string, data: any) => Promise<boolean>;
    delete: (id: string) => Promise<boolean>;
    getApplicationsForUser: (userId: string) => Promise<any[]>;
    extendOffer: (candidateId: string) => Promise<boolean>;
    acceptOffer: (candidateId: string) => Promise<{ success: boolean; message?: string }>;
    declineOffer: (candidateId: string) => Promise<boolean>;
  };
  resume: {
    selectFile: () => Promise<{ canceled: boolean; filePath?: string }>;
    upload: (filePath: string, candidateId: string) => Promise<any>;
    analyze: (candidateId: string, jobDescriptionId: string) => Promise<any>;
  };
  jobDescription: {
    create: (data: any) => Promise<any>;
    getAll: () => Promise<any[]>;
    getById: (id: string) => Promise<any>;
    update: (id: string, data: any) => Promise<boolean>;
    delete: (id: string) => Promise<boolean>;
  };
  skillGap: {
    analyze: (candidateId: string, jobDescriptionId: string) => Promise<any>;
  };
  interview: {
    create: (candidateId: string, jobDescriptionId: number) => Promise<number>;
    schedule: (candidateId: string, jobDescriptionId: number, scheduledFor?: number, source?: 'auto' | 'manual' | 'batch') => Promise<number>;
    getById: (interviewId: number) => Promise<any>;
    getByCandidate: (candidateId: string) => Promise<any[]>;
    start: (interviewId: number) => Promise<{ success: boolean }>;
    saveAnswer: (interviewId: number, answer: any) => Promise<{ success: boolean }>;
    complete: (interviewId: number) => Promise<{ success: boolean }>;
    analyzeTranscript: (transcript: string, question: any, duration: number) => Promise<any>;
    getAll: () => Promise<any[]>;
    createBulk: (candidateIds: string[], jobDescriptionId: number, scheduledFor?: number) => Promise<number[]>;
  };
  seed: {
    jobDescriptions: () => Promise<{ count: number }>;
  };
  auth: {
    login: (username: string, password: string) => Promise<any>;
    register: (username: string, email: string, password: string, role: string, fullName?: string) => Promise<any>;
    resetPassword: (username: string, email: string, newPassword: string) => Promise<any>;
    getUserById: (userId: string) => Promise<any>;
    getUserByUsername: (username: string) => Promise<any>;
  };
  settings: {
    get: (key: string) => Promise<any>;
    set: (key: string, value: any) => Promise<void>;
  };
  export: {
    candidateReport: (candidateId: string) => Promise<any>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
