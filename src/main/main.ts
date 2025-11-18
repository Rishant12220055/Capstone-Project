import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import { DatabaseService } from './services/database.service';
import { FileStorageService } from './services/file-storage.service';
import { ResumeParserService } from './services/resume-parser.service';
import { ScoringService } from './services/scoring.service';
import { InterviewService } from './services/interview.service';
import { SpeechToTextService } from './services/speech-to-text.service';

let mainWindow: BrowserWindow | null = null;
let dbService: DatabaseService;
let fileStorageService: FileStorageService;
let resumeParserService: ResumeParserService;
let scoringService: ScoringService;
let interviewService: InterviewService;
let speechToTextService: SpeechToTextService;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
    title: 'Quick Screening - AI-Powered Recruitment',
  });

  // Set CSP
  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': ["script-src 'self' 'unsafe-inline'"]
      }
    });
  });

  // Handle media permissions for camera and microphone
  mainWindow.webContents.session.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowedPermissions = ['media', 'mediaKeySystem', 'geolocation', 'notifications', 'midi', 'midiSysex', 'pointerLock', 'fullscreen', 'openExternal'];
    
    if (allowedPermissions.includes(permission)) {
      callback(true); // Auto-grant permission
    } else {
      callback(false);
    }
  });

  // Handle permission checks
  mainWindow.webContents.session.setPermissionCheckHandler((_webContents, permission) => {
    if (permission === 'media') {
      return true;
    }
    return false;
  });

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    const indexPath = path.join(__dirname, '../renderer/index.html');
    console.log('Loading file from:', indexPath);
    mainWindow.loadFile(indexPath);
  }

  // Log console messages from renderer
  mainWindow.webContents.on('console-message', (_event, _level, message) => {
    console.log('Renderer console:', message);
  });

  // Log any loading errors
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorCode, errorDescription);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function initializeServices() {
  const userDataPath = app.getPath('userData');
  
  // Initialize database
  dbService = new DatabaseService(path.join(userDataPath, 'quickscreening.db'));
  await dbService.initialize();

  // Initialize file storage
  fileStorageService = new FileStorageService(path.join(userDataPath, 'vault'));

  // Initialize services
  resumeParserService = new ResumeParserService();
  
  // Initialize scoring and interview services with OpenRouter API key (optional)
  const openRouterApiKey = process.env.OPENROUTER_API_KEY || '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';
  scoringService = new ScoringService(openRouterApiKey);
  interviewService = new InterviewService(dbService.getDatabase(), openRouterApiKey);
  
  speechToTextService = new SpeechToTextService();

  console.log('All services initialized successfully');
}

// App lifecycle
app.on('ready', async () => {
  await initializeServices();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// IPC Handlers

// Candidate Management
ipcMain.handle('candidate:create', async (_, candidateData) => {
  return await dbService.createCandidate(candidateData);
});

ipcMain.handle('candidate:getAll', async () => {
  return await dbService.getAllCandidates();
});

ipcMain.handle('candidate:getById', async (_, id) => {
  return await dbService.getCandidateById(id);
});

ipcMain.handle('candidate:update', async (_, id, data) => {
  return await dbService.updateCandidate(id, data);
});

ipcMain.handle('candidate:delete', async (_, id) => {
  return await dbService.deleteCandidate(id);
});

// Candidate applications & offers
ipcMain.handle('candidate:getApplicationsForUser', async (_, userId) => {
  return await dbService.getApplicationsForUser(userId);
});

ipcMain.handle('candidate:extendOffer', async (_, candidateId) => {
  return await dbService.extendOffer(candidateId);
});

ipcMain.handle('candidate:acceptOffer', async (_, candidateId) => {
  return await dbService.acceptOffer(candidateId);
});

ipcMain.handle('candidate:declineOffer', async (_, candidateId) => {
  return await dbService.declineOffer(candidateId);
});

// Resume Processing
ipcMain.handle('file:selectResume', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      { name: 'Documents', extensions: ['pdf', 'doc', 'docx'] }
    ]
  });
  
  if (result.canceled) {
    return { canceled: true };
  }
  
  return { canceled: false, filePath: result.filePaths[0] };
});

ipcMain.handle('resume:upload', async (_, filePath, candidateId) => {
  try {
    console.log('Resume upload started for candidate:', candidateId);
    
    // Parse resume
    const parsedData = await resumeParserService.parseResume(filePath);
    console.log('Resume parsed, skills:', parsedData.skills);
    
    // Store resume file
    const storedPath = await fileStorageService.storeResume(filePath, candidateId);
    console.log('Resume stored at:', storedPath);
    
    // Update candidate with parsed data
    const updateResult = await dbService.updateCandidate(candidateId, {
      resumePath: storedPath,
      skills: parsedData.skills,
      experience: parsedData.experience,
      education: parsedData.education,
      projects: parsedData.projects,
    });
    console.log('Update result:', updateResult);
    
    // Verify the update
    const updatedCandidate = await dbService.getCandidateById(candidateId);
    console.log('Updated candidate resumePath:', updatedCandidate?.resumePath);
    console.log('Updated candidate skills:', updatedCandidate?.skills);

    return { success: true, data: parsedData };
  } catch (error: any) {
    console.error('Resume upload error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('resume:analyze', async (_, candidateId, jobDescriptionId) => {
  try {
    const candidate = await dbService.getCandidateById(candidateId);
    const jobDescription = await dbService.getJobDescriptionById(jobDescriptionId);

    if (!candidate || !jobDescription) {
      throw new Error('Candidate or Job Description not found');
    }

    // Calculate relevance score (with AI insights)
    const scores = await scoringService.calculateResumeScore(candidate, jobDescription);
    
    // Update candidate scores
    await dbService.updateCandidateScores(candidateId, {
      resumeScore: scores.overallScore,
      skillMatchScore: scores.skillScore,
      experienceScore: scores.experienceScore,
    });

    // Auto-shortlist based on intelligent thresholds:
    // - Skill score is most important (60% of decision)
    // - Overall score must be reasonable (>= 60)
    // - OR if overall score is very high (>= 75), auto-shortlist
    let interviewId: number | null = null;
    const shouldShortlist = (scores.skillScore >= 70 && scores.overallScore >= 60) || scores.overallScore >= 75;
    
    if (shouldShortlist) {
      await dbService.updateCandidate(candidateId, { status: 'shortlisted' });
      if (candidate.jobDescriptionId) {
        const existing = interviewService.getCandidateInterviews(candidateId) || [];
        const hasForJD = existing.some((i: any) => i.job_description_id === jobDescriptionId);
        if (!hasForJD) {
          interviewId = await interviewService.createInterview(candidateId, Number(jobDescriptionId));
        }
      }
    }

    return { success: true, scores, interviewId };
  } catch (error: any) {
    console.error('Resume analysis error:', error);
    return { success: false, error: error.message };
  }
});

// Job Description Management
ipcMain.handle('jobDescription:create', async (_, jdData) => {
  return await dbService.createJobDescription(jdData);
});

ipcMain.handle('jobDescription:getAll', async () => {
  return await dbService.getAllJobDescriptions();
});

ipcMain.handle('jobDescription:getById', async (_, id) => {
  return await dbService.getJobDescriptionById(id);
});

ipcMain.handle('jobDescription:update', async (_, id, data) => {
  return await dbService.updateJobDescription(id, data);
});

ipcMain.handle('jobDescription:delete', async (_, id) => {
  return await dbService.deleteJobDescription(id);
});

// Skill Gap Analysis
ipcMain.handle('skillGap:analyze', async (_, candidateId, jobDescriptionId) => {
  try {
    const candidate = await dbService.getCandidateById(candidateId);
    const jobDescription = await dbService.getJobDescriptionById(jobDescriptionId);

    if (!candidate || !jobDescription) {
      throw new Error('Candidate or Job Description not found');
    }

    const analysis = scoringService.analyzeSkillGap(candidate, jobDescription);
    
    return { success: true, analysis };
  } catch (error: any) {
    console.error('Skill gap analysis error:', error);
    return { success: false, error: error.message };
  }
});

// Interview Management (Phase 2)
// Interview handlers
ipcMain.handle('interview:create', async (_, candidateId, jobDescriptionId) => {
  return interviewService.createInterview(candidateId, jobDescriptionId);
});

ipcMain.handle('interview:getById', async (_, interviewId) => {
  return interviewService.getInterview(interviewId);
});

ipcMain.handle('interview:getByCandidate', async (_, candidateId) => {
  return interviewService.getCandidateInterviews(candidateId);
});

ipcMain.handle('interview:start', async (_, interviewId) => {
  interviewService.startInterview(interviewId);
  return { success: true };
});

ipcMain.handle('interview:saveAnswer', async (_, interviewId, answer) => {
  interviewService.saveAnswer(interviewId, answer);
  return { success: true };
});

ipcMain.handle('interview:complete', async (_, interviewId) => {
  interviewService.completeInterview(interviewId);
  return { success: true };
});

ipcMain.handle('interview:analyzeTranscript', async (_, transcript, question, duration) => {
  return speechToTextService.analyzeTranscript(transcript, question, duration);
});

// Recruiter: list all interviews
ipcMain.handle('interview:getAll', async () => {
  // basic implementation via DB directly for now
  const db = dbService.getDatabase();
  const rows = db.prepare(`
    SELECT i.*, c.name as candidate_name, c.email as candidate_email, jd.title as job_title
    FROM interviews i
    LEFT JOIN candidates c ON c.id = i.candidate_id
    LEFT JOIN job_descriptions jd ON jd.id = i.job_description_id
    ORDER BY i.created_at DESC
  `).all() as any[];
  return rows.map(r => ({
    ...r,
    questions: r.questions ? JSON.parse(r.questions) : [],
    answers: r.answers ? JSON.parse(r.answers) : [],
  }));
});

// Scheduling helpers
ipcMain.handle('interview:schedule', async (_,
  candidateId: string,
  jobDescriptionId: number,
  scheduledFor?: number,
  source?: 'auto' | 'manual' | 'batch'
) => {
  return interviewService.createInterview(candidateId, jobDescriptionId, {
    scheduledFor,
    scheduledSource: source || 'manual',
  });
});

ipcMain.handle('interview:createBulk', async (_,
  candidateIds: string[],
  jobDescriptionId: number,
  scheduledFor?: number
) => {
  return interviewService.createInterviewsBulk(candidateIds, jobDescriptionId, {
    scheduledFor,
    scheduledSource: 'batch',
  });
});

// Seed data
ipcMain.handle('seed:jobDescriptions', async () => {
  const count = dbService.seedJobDescriptions();
  return { count };
});

// Authentication
ipcMain.handle('auth:login', async (_, username, password) => {
  return dbService.authenticateUser(username, password);
});

ipcMain.handle('auth:register', async (_, username, email, password, role, fullName) => {
  return dbService.createUser(username, email, password, role, fullName);
});

ipcMain.handle('auth:resetPassword', async (_, username, email, newPassword) => {
  return dbService.resetPassword(username, email, newPassword);
});

ipcMain.handle('auth:getUserById', async (_, userId) => {
  return dbService.getUserById(userId);
});

ipcMain.handle('auth:getUserByUsername', async (_, username) => {
  return dbService.getUserByUsername(username);
});

// Settings
ipcMain.handle('settings:get', async (_, key) => {
  return await dbService.getSetting(key);
});

ipcMain.handle('settings:set', async (_, key, value) => {
  return await dbService.setSetting(key, value);
});

// Export functionality
ipcMain.handle('export:candidateReport', async (_, candidateId) => {
  try {
    // PDF generation will be implemented in Phase 4
    // Candidate data will be used for report generation
    return { success: true, message: 'Export functionality coming in Phase 4', candidateId };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
});

export { dbService, fileStorageService, resumeParserService, scoringService };
