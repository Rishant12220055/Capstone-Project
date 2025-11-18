# Quick Screening - Development Documentation

## Project Overview

Quick Screening is a desktop application built with Electron and React that automates the candidate screening process for recruitment teams. This document provides technical details for developers working on the project.

## Architecture

### Technology Stack

#### Frontend (Renderer Process)
- **Framework**: React 18.2
- **Language**: TypeScript 5.3
- **Build Tool**: Vite 5.0
- **Routing**: React Router DOM 6.21
- **Charts**: Recharts 2.10 (for visualization)

#### Backend (Main Process)
- **Runtime**: Electron 28.1
- **Language**: TypeScript 5.3
- **Database**: better-sqlite3 9.2
- **File Processing**: 
  - PDF parsing: pdf-parse 1.1
  - DOCX parsing: mammoth 1.6
- **NLP**: 
  - natural 6.10
  - compromise 14.11
- **Encryption**: crypto-js 4.2

### Application Structure

```
Renderer Process (React UI)
    ↕ IPC Communication via contextBridge
Main Process (Electron)
    ↕
Services Layer
├── Database Service (SQLite)
├── File Storage Service (Encrypted)
├── Resume Parser Service (NLP)
└── Scoring Service (Algorithms)
```

## Core Services

### 1. Database Service (`database.service.ts`)

**Purpose**: Manage all data persistence using SQLite

**Tables**:
- `candidates`: Candidate information and scores
- `job_descriptions`: Job requirements and specifications
- `interviews`: Interview records and transcripts
- `settings`: Application configuration

**Key Methods**:
```typescript
createCandidate(data): Candidate
getAllCandidates(): Candidate[]
getCandidateById(id): Candidate | null
updateCandidateScores(id, scores): boolean
createJobDescription(data): JobDescription
```

**Features**:
- Automatic timestamp management
- JSON serialization for complex fields
- Cascade deletes with foreign keys
- Indexed queries for performance

### 2. File Storage Service (`file-storage.service.ts`)

**Purpose**: Securely store files with encryption

**Encryption**: AES-256-CBC

**Storage Locations**:
- Resumes: `{userData}/vault/resumes/`
- Interviews: `{userData}/vault/interviews/`

**Key Methods**:
```typescript
storeResume(sourcePath, candidateId): Promise<string>
storeInterviewRecording(sourcePath, interviewId): Promise<string>
retrieveFile(filePath): Promise<Buffer>
deleteFile(filePath): Promise<void>
cleanupOldFiles(daysToRetain): Promise<number>
```

**Security Features**:
- Random IV per file
- Encrypted at rest
- Secure key derivation (scrypt)

### 3. Resume Parser Service (`resume-parser.service.ts`)

**Purpose**: Extract structured data from resume documents

**Supported Formats**: PDF, DOCX

**Extraction Capabilities**:
- Personal contact information
- Skills (technical & soft)
- Work experience with duration calculation
- Education history
- Project descriptions

**NLP Libraries Used**:
- `natural`: Tokenization
- `compromise`: Named entity recognition
- `pdf-parse`: PDF text extraction
- `mammoth`: DOCX text extraction

**Skill Database**: 100+ common technical skills predefined

**Key Methods**:
```typescript
parseResume(filePath): Promise<ParsedResume>
extractSkills(text): string[]
extractExperience(text): ExperienceItem[]
extractEducation(text): EducationItem[]
```

### 4. Scoring Service (`scoring.service.ts`)

**Purpose**: Calculate candidate scores and rankings

**Scoring Components**:

1. **Resume Score** (0-100)
   ```
   Overall = (Skills × 0.5) + (Experience × 0.3) + (Education × 0.2)
   ```

2. **Skill Score**
   - Required skills: 80% weight
   - Preferred skills: 20% weight
   - Fuzzy matching for skill names

3. **Experience Score**
   - Years of experience comparison
   - Role relevance analysis

4. **Education Score**
   - Degree level matching
   - Field relevance

**Key Methods**:
```typescript
calculateResumeScore(candidate, jobDescription): ResumeScore
analyzeSkillGap(candidate, jobDescription): SkillGapAnalysis
generateHiringRecommendation(candidate): Recommendation
```

## IPC Communication

### Architecture

```
React Component → window.electronAPI → contextBridge → ipcRenderer
                                                           ↓
                                                       ipcMain
                                                           ↓
                                                    Service Layer
```

### API Surface

All IPC channels are exposed via `window.electronAPI`:

```typescript
interface ElectronAPI {
  candidate: {
    create, getAll, getById, update, delete
  }
  resume: {
    upload, analyze
  }
  jobDescription: {
    create, getAll, getById, update, delete
  }
  skillGap: {
    analyze
  }
  interview: {
    create, getByCandidate, update
  }
  settings: {
    get, set
  }
  export: {
    candidateReport
  }
}
```

### Security

- **Context Isolation**: Enabled
- **Node Integration**: Disabled
- **Preload Script**: All APIs exposed through controlled bridge
- **No eval()**: CSP compliant

## Database Schema

### Candidates Table

```sql
CREATE TABLE candidates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  resumePath TEXT,
  skills TEXT,              -- JSON array
  experience TEXT,          -- JSON array
  education TEXT,           -- JSON array
  projects TEXT,            -- JSON array
  resumeScore REAL,
  skillMatchScore REAL,
  experienceScore REAL,
  technicalScore REAL,
  behavioralScore REAL,
  overallScore REAL,
  status TEXT DEFAULT 'new',
  appliedPosition TEXT,
  jobDescriptionId TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
)
```

### Job Descriptions Table

```sql
CREATE TABLE job_descriptions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  requiredSkills TEXT NOT NULL,    -- JSON array
  preferredSkills TEXT,             -- JSON array
  experienceRequired TEXT,
  education TEXT,
  responsibilities TEXT,            -- JSON array
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
)
```

## Frontend Architecture

### Component Hierarchy

```
App
└── Layout
    ├── Sidebar (Navigation)
    └── Outlet (Route Content)
        ├── Dashboard
        ├── Candidates
        ├── CandidateDetail
        ├── JobDescriptions
        ├── JobDescriptionDetail
        ├── Interview (Phase 2)
        └── Settings
```

### State Management

Currently using **React Hooks** (useState, useEffect) for local state.

Future consideration: Redux/Zustand for global state if complexity increases.

### Styling Approach

- **CSS Modules**: Component-specific styles
- **Global CSS**: Utility classes and design system
- **CSS Variables**: Theming support

### Design System

**Color Palette**:
- Primary: `#2563eb` (Blue)
- Success: `#10b981` (Green)
- Warning: `#f59e0b` (Amber)
- Danger: `#ef4444` (Red)
- Background: `#f8fafc` (Gray-50)

**Typography**:
- Font: System fonts stack
- Sizes: 0.75rem to 2rem (responsive)

## Development Workflow

### Running Locally

1. Start Vite dev server: `npm run dev:renderer`
2. Start Electron: `npm run dev:main`

### Build Process

1. **Renderer Build**: Vite bundles React app to `dist/renderer`
2. **Main Build**: TypeScript compiles to `dist/main`
3. **Electron Package**: Combines both into executable

### Hot Reload

- Renderer: ✅ Vite HMR enabled
- Main: ❌ Requires restart (can improve with nodemon)

## Testing Strategy

### Planned Test Coverage

#### Unit Tests
- Resume parser accuracy
- Scoring algorithm correctness
- Skill matching logic

#### Integration Tests
- IPC communication
- Database operations
- File encryption/decryption

#### E2E Tests
- Full candidate workflow
- Resume upload & analysis
- JD creation & matching

### Testing Tools (To Implement)

- **Unit**: Jest + @testing-library/react
- **E2E**: Playwright or Spectron
- **Coverage**: Istanbul/NYC

## Performance Considerations

### Optimizations

1. **Database Indexing**: Email, status, job ID
2. **Lazy Loading**: Routes code-split via React.lazy()
3. **Virtual Scrolling**: For large candidate lists (future)
4. **Worker Threads**: For heavy parsing (future)

### Performance Targets

- Resume parsing: < 10 seconds
- UI interactions: < 100ms
- Database queries: < 50ms
- App startup: < 3 seconds

## Security Considerations

### Implemented

- ✅ File encryption (AES-256)
- ✅ Context isolation
- ✅ No node integration in renderer
- ✅ Input validation on IPC boundaries

### Future Enhancements

- [ ] CSRF protection for cloud sync
- [ ] User authentication (multi-user)
- [ ] Audit logging
- [ ] Data export encryption

## Error Handling

### Strategy

1. **Main Process**: Try-catch with logging
2. **IPC Handlers**: Return `{ success, data/error }` pattern
3. **Renderer**: Display user-friendly error messages

### Error Types

- Network errors (cloud sync)
- File parsing errors
- Database constraint violations
- Permission errors (camera/mic in Phase 2)

## Logging

### Current Implementation

- Console logs in development
- Error logs to stderr

### Future: Structured Logging

```typescript
logger.info('Resume parsed', { candidateId, duration });
logger.error('Database error', { error, query });
```

## Extension Points (Phase 2-4)

### Phase 2: Adaptive Interview

**New Services**:
- `interview.service.ts`: Manage interview sessions
- `speech-recognition.service.ts`: STT integration
- `question-generator.service.ts`: Dynamic Q&A

**New UI**:
- Video recording interface
- Real-time transcription display
- Question prompts

### Phase 3: Behavioral Analysis

**New Services**:
- `facial-analysis.service.ts`: Expression detection
- `behavioral-scoring.service.ts`: Confidence metrics

**Libraries to Add**:
- TensorFlow.js or face-api.js
- MediaPipe for pose detection

### Phase 4: AI Assistant & Cloud

**New Services**:
- `report-generator.service.ts`: PDF export
- `cloud-sync.service.ts`: Remote backup
- `ai-assistant.service.ts`: Recommendations

**Libraries to Add**:
- PDFKit for report generation
- AWS SDK or Firebase for cloud
- OpenAI API for AI summaries

## Build & Deployment

### Production Build

```powershell
npm run build        # Build both renderer and main
npm run package      # Create executable
npm run make         # Create installer
```

### Distribution

- **Windows**: Squirrel installer (.exe)
- **macOS**: DMG (future)
- **Linux**: DEB/RPM (future)

### Auto-Update (Phase 4)

Use `electron-updater` for seamless updates.

## Environment Variables

Create `.env` file for configuration:

```env
NODE_ENV=development
VITE_APP_NAME=Quick Screening
ENCRYPTION_KEY=<secret-key>
CLOUD_SYNC_ENABLED=false
```

## Contribution Guidelines

### Code Style

- **Formatting**: Prettier (to configure)
- **Linting**: ESLint with TypeScript rules
- **Naming**: camelCase for variables, PascalCase for components

### Commit Convention

```
feat: Add resume parsing service
fix: Correct skill matching algorithm
docs: Update README with installation steps
refactor: Simplify scoring calculation
```

### Pull Request Process

1. Create feature branch
2. Implement with tests
3. Update documentation
4. Submit PR with description

## Known Limitations

### Phase 1 (Current)

- No user authentication (single-user app)
- Limited to Windows (Electron supports cross-platform)
- Resume parsing accuracy depends on format
- English language only

### Technical Debt

- Add comprehensive error boundaries
- Implement proper logging system
- Add unit test coverage
- Optimize re-renders in React

## Future Enhancements

### Short-term

- [ ] Bulk resume upload
- [ ] Advanced filtering/search
- [ ] Export candidate lists (CSV)
- [ ] Customizable scoring weights

### Long-term

- [ ] Multi-language support
- [ ] Cloud collaboration features
- [ ] Integration with LinkedIn
- [ ] Mobile companion app
- [ ] API for third-party integrations

## Resources

### Documentation

- [Electron Docs](https://www.electronjs.org/docs)
- [React Docs](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3)

### Tools

- VS Code with extensions:
  - ESLint
  - Prettier
  - TypeScript
  - React Developer Tools

## Troubleshooting Development Issues

### TypeScript Errors

Most errors are due to missing type definitions. Install:
```powershell
npm install --save-dev @types/node
```

### Build Errors

Clear cache and rebuild:
```powershell
rm -r dist
npm run build
```

### Database Lock

Close all app instances before accessing DB directly.

---

**Last Updated**: November 10, 2025  
**Version**: 1.0.0-mvp  
**Maintainer**: Development Team
