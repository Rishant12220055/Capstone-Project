import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';

export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone?: string;
  resumePath?: string;
  skills?: string[];
  experience?: any[];
  education?: any[];
  projects?: any[];
  resumeScore?: number;
  skillMatchScore?: number;
  experienceScore?: number;
  technicalScore?: number;
  behavioralScore?: number;
  overallScore?: number;
  status: 'new' | 'screening' | 'interview' | 'shortlisted' | 'offer_extended' | 'offer_declined' | 'rejected' | 'hired';
  appliedPosition?: string;
  jobDescriptionId?: string;
  candidateUserId?: string;
  offerStatus?: 'none' | 'extended' | 'accepted' | 'declined';
  offerExtendedAt?: string | null;
  offerAcceptedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobDescription {
  id: number;
  title: string;
  department?: string;
  location?: string;
  employmentType?: string;
  experienceLevel?: string;
  description: string;
  salary?: string;
  status?: string;
  requiredSkills?: string[];
  preferredSkills?: string[];
  responsibilities?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Interview {
  id: string;
  candidateId: string;
  jobDescriptionId: string;
  scheduledAt?: string;
  conductedAt?: string;
  transcript?: string;
  videoPath?: string;
  questions?: any[];
  answers?: any[];
  overallScore?: number;
  technicalScore?: number;
  behavioralScore?: number;
  confidenceScore?: number;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  scheduledSource?: 'auto' | 'manual' | 'batch';
  createdAt: string;
  updatedAt: string;
}

export class DatabaseService {
  private db: Database.Database;
  private dbPath: string;

  constructor(dbPath: string) {
    this.dbPath = dbPath;
    
    // Ensure directory exists
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
  }

  async initialize(): Promise<void> {
    // Create tables
    this.createTables();
    // Ensure demo accounts exist (idempotent)
    this.seedDefaultUsers();
    console.log('Database initialized at:', this.dbPath);
  }

  private createTables(): void {
    // Users table for authentication
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('candidate', 'recruiter', 'admin')),
        full_name TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        last_login TEXT
      )
    `);

    // Candidates table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS candidates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT,
        resumePath TEXT,
        skills TEXT,
        experience TEXT,
        education TEXT,
        projects TEXT,
        resumeScore REAL,
        skillMatchScore REAL,
        experienceScore REAL,
        technicalScore REAL,
        behavioralScore REAL,
        overallScore REAL,
        status TEXT DEFAULT 'new',
        appliedPosition TEXT,
        jobDescriptionId TEXT,
        candidateUserId TEXT,
        offerStatus TEXT DEFAULT 'none',
        offerExtendedAt TEXT,
        offerAcceptedAt TEXT,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);

    // Job Descriptions table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS job_descriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        department TEXT,
        location TEXT,
        employment_type TEXT,
        experience_level TEXT,
        description TEXT NOT NULL,
        salary TEXT,
        status TEXT DEFAULT 'active',
        required_skills TEXT,
        preferred_skills TEXT,
        responsibilities TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `);

    // Interviews table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS interviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        candidate_id TEXT NOT NULL,
        job_description_id INTEGER NOT NULL,
        status TEXT DEFAULT 'scheduled',
        questions TEXT,
        answers TEXT,
        overall_score REAL DEFAULT 0,
        technical_score REAL DEFAULT 0,
        behavioral_score REAL DEFAULT 0,
        confidence_score REAL DEFAULT 0,
        start_time INTEGER,
        end_time INTEGER,
        notes TEXT,
        video_path TEXT,
        scheduled_for INTEGER,
        scheduled_source TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE,
        FOREIGN KEY (job_description_id) REFERENCES job_descriptions(id) ON DELETE CASCADE
      )
    `);

    // Settings table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);

    // Migrate job_descriptions table if needed
    this.migrateJobDescriptionsTable();
    this.ensureCandidateSchema();
    this.ensureInterviewSchema();

    // Create indexes (after ensuring schema)
    try {
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        CREATE INDEX IF NOT EXISTS idx_candidates_email ON candidates(email);
        CREATE INDEX IF NOT EXISTS idx_candidates_status ON candidates(status);
        CREATE INDEX IF NOT EXISTS idx_candidates_jd ON candidates(jobDescriptionId);
        CREATE INDEX IF NOT EXISTS idx_candidates_user ON candidates(candidateUserId);
        CREATE INDEX IF NOT EXISTS idx_interviews_candidate ON interviews(candidate_id);
        CREATE INDEX IF NOT EXISTS idx_interviews_status ON interviews(status);
      `);
    } catch (e) {
      console.error('Index creation error:', e);
    }
  }

  private migrateJobDescriptionsTable(): void {
    // Check if old table exists and needs migration
    try {
      const tableInfo = this.db.prepare("PRAGMA table_info(job_descriptions)").all() as any[];
      const hasDepartment = tableInfo.some(col => col.name === 'department');
      
      if (!hasDepartment && tableInfo.length > 0) {
        console.log('Migrating job_descriptions table to new schema...');
        
        // Drop old table and recreate
        this.db.exec('DROP TABLE IF EXISTS job_descriptions');
        this.db.exec(`
          CREATE TABLE job_descriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            department TEXT,
            location TEXT,
            employment_type TEXT,
            experience_level TEXT,
            description TEXT NOT NULL,
            salary TEXT,
            status TEXT DEFAULT 'active',
            required_skills TEXT,
            preferred_skills TEXT,
            responsibilities TEXT,
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL
          )
        `);
        
        console.log('Migration complete!');
      }
    } catch (error) {
      console.error('Migration error:', error);
    }
  }

  private ensureColumn(table: string, column: string, definition: string): void {
    const info = this.db.prepare(`PRAGMA table_info(${table})`).all() as any[];
    const exists = info.some(col => col.name === column);
    if (!exists) {
      try {
        this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
      } catch (error) {
        console.error(`Failed to add column ${column} to ${table}:`, error);
      }
    }
  }

  private ensureCandidateSchema(): void {
    this.ensureColumn('candidates', 'candidateUserId', 'candidateUserId TEXT');
    this.ensureColumn('candidates', 'offerStatus', "offerStatus TEXT DEFAULT 'none'");
    this.ensureColumn('candidates', 'offerExtendedAt', 'offerExtendedAt TEXT');
    this.ensureColumn('candidates', 'offerAcceptedAt', 'offerAcceptedAt TEXT');
  }

  private ensureInterviewSchema(): void {
    this.ensureColumn('interviews', 'scheduled_for', 'scheduled_for INTEGER');
    this.ensureColumn('interviews', 'scheduled_source', "scheduled_source TEXT");
  }

  // Candidate CRUD operations
  createCandidate(data: Partial<Candidate>): Candidate {
    const now = new Date().toISOString();
    const candidate: Candidate = {
      id: this.generateId(),
      name: data.name || '',
      email: data.email || '',
      phone: data.phone,
      status: data.status || 'new',
      appliedPosition: data.appliedPosition,
      jobDescriptionId: data.jobDescriptionId,
      candidateUserId: data.candidateUserId,
      offerStatus: data.offerStatus || 'none',
      offerExtendedAt: data.offerExtendedAt || null,
      offerAcceptedAt: data.offerAcceptedAt || null,
      createdAt: now,
      updatedAt: now,
    };

    const stmt = this.db.prepare(`
      INSERT INTO candidates (
        id, name, email, phone, status, appliedPosition,
        jobDescriptionId, candidateUserId, offerStatus, offerExtendedAt,
        offerAcceptedAt, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      candidate.id,
      candidate.name,
      candidate.email,
      candidate.phone || null,
      candidate.status,
      candidate.appliedPosition || null,
      candidate.jobDescriptionId || null,
      candidate.candidateUserId || null,
      candidate.offerStatus,
      candidate.offerExtendedAt || null,
      candidate.offerAcceptedAt || null,
      candidate.createdAt,
      candidate.updatedAt
    );

    return candidate;
  }

  getAllCandidates(): Candidate[] {
    const stmt = this.db.prepare('SELECT * FROM candidates ORDER BY createdAt DESC');
    const rows = stmt.all() as any[];
    return rows.map((row) => this.deserializeCandidate(row));
  }

  getCandidateById(id: string): Candidate | null {
    const stmt = this.db.prepare('SELECT * FROM candidates WHERE id = ?');
    const row = stmt.get(id) as any;
    return row ? this.deserializeCandidate(row) : null;
  }

  getApplicationsForUser(userId: string): Candidate[] {
    const stmt = this.db.prepare(`
      SELECT * FROM candidates
      WHERE candidateUserId = ? OR id LIKE ?
      ORDER BY createdAt DESC
    `);

    const rows = stmt.all(userId, `app-${userId}-%`) as any[];
    return rows.map((row) => this.deserializeCandidate(row));
  }

  updateCandidate(id: string, data: Partial<Candidate>): boolean {
    const now = new Date().toISOString();
    const updates: string[] = [];
    const values: any[] = [];

    console.log('[updateCandidate] Updating candidate:', id);
    console.log('[updateCandidate] Data to update:', JSON.stringify(data, null, 2));

    Object.keys(data).forEach((key) => {
      if (key !== 'id' && key !== 'createdAt') {
        const value = (data as any)[key];
        if (Array.isArray(value) || typeof value === 'object') {
          updates.push(`${key} = ?`);
          values.push(JSON.stringify(value));
        } else {
          updates.push(`${key} = ?`);
          values.push(value);
        }
      }
    });

    updates.push('updatedAt = ?');
    values.push(now);
    values.push(id);

    console.log('[updateCandidate] SQL updates:', updates);
    console.log('[updateCandidate] Values:', values);

    const stmt = this.db.prepare(`
      UPDATE candidates SET ${updates.join(', ')} WHERE id = ?
    `);

    const result = stmt.run(...values);
    console.log('[updateCandidate] Result changes:', result.changes);
    return result.changes > 0;
  }

  updateCandidateScores(id: string, scores: {
    resumeScore?: number;
    skillMatchScore?: number;
    experienceScore?: number;
    technicalScore?: number;
    behavioralScore?: number;
  }): boolean {
    const updates: string[] = [];
    const values: any[] = [];

    Object.entries(scores).forEach(([key, value]) => {
      updates.push(`${key} = ?`);
      values.push(value);
    });

    // Calculate overall score from only high-level scores (not component scores)
    // Only consider resumeScore, technicalScore, and behavioralScore
    const highLevelScores: number[] = [];
    if (scores.resumeScore !== undefined && scores.resumeScore !== null) {
      highLevelScores.push(scores.resumeScore);
    }
    if (scores.technicalScore !== undefined && scores.technicalScore !== null) {
      highLevelScores.push(scores.technicalScore);
    }
    if (scores.behavioralScore !== undefined && scores.behavioralScore !== null) {
      highLevelScores.push(scores.behavioralScore);
    }
    
    if (highLevelScores.length > 0) {
      const overallScore = highLevelScores.reduce((a, b) => a + b, 0) / highLevelScores.length;
      updates.push('overallScore = ?');
      values.push(Math.round(overallScore));
    }

    updates.push('updatedAt = ?');
    values.push(new Date().toISOString());
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE candidates SET ${updates.join(', ')} WHERE id = ?
    `);

    const result = stmt.run(...values);
    return result.changes > 0;
  }

  deleteCandidate(id: string): boolean {
    const stmt = this.db.prepare('DELETE FROM candidates WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  extendOffer(candidateId: string): boolean {
    const candidate = this.getCandidateById(candidateId);
    if (!candidate) {
      return false;
    }

    if (candidate.offerStatus === 'accepted') {
      return true; // already accepted, treat as no-op
    }

    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE candidates
      SET status = 'offer_extended', offerStatus = 'extended', offerExtendedAt = ?, updatedAt = ?
      WHERE id = ?
    `);
    const result = stmt.run(now, now, candidateId);
    return result.changes > 0;
  }

  acceptOffer(candidateId: string): { success: boolean; message?: string } {
    const candidate = this.getCandidateById(candidateId);
    if (!candidate) {
      return { success: false, message: 'Application not found' };
    }

    if (candidate.offerStatus !== 'extended') {
      return { success: false, message: 'Offer is not available to accept' };
    }

    const ownerId = this.resolveCandidateUserId(candidate);
    if (!ownerId) {
      return { success: false, message: 'Unable to determine candidate owner' };
    }

    const existingAccepted = this.db.prepare(`
      SELECT id FROM candidates
      WHERE candidateUserId = ? AND offerStatus = 'accepted' AND id != ?
    `).get(ownerId, candidateId) as any;

    if (existingAccepted) {
      return { success: false, message: 'Another offer has already been accepted' };
    }

    const now = new Date().toISOString();

    const txn = this.db.transaction(() => {
      // Decline any other extended offers for same candidate
      this.db.prepare(`
        UPDATE candidates
        SET offerStatus = 'declined', status = 'offer_declined', updatedAt = ?
        WHERE candidateUserId = ? AND id != ? AND offerStatus = 'extended'
      `).run(now, ownerId, candidateId);

      this.db.prepare(`
        UPDATE candidates
        SET offerStatus = 'accepted', offerAcceptedAt = ?, status = 'hired', updatedAt = ?
        WHERE id = ?
      `).run(now, now, candidateId);
    });

    txn();
    return { success: true };
  }

  declineOffer(candidateId: string): boolean {
    const candidate = this.getCandidateById(candidateId);
    if (!candidate) {
      return false;
    }

    if (candidate.offerStatus !== 'extended') {
      // Nothing to do
      return true;
    }

    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE candidates
      SET offerStatus = 'declined', status = 'offer_declined', updatedAt = ?
      WHERE id = ?
    `);
    const result = stmt.run(now, candidateId);
    return result.changes > 0;
  }

  // Job Description CRUD operations
  createJobDescription(data: Partial<JobDescription>): JobDescription {
    const now = Date.now();
    
    const stmt = this.db.prepare(`
      INSERT INTO job_descriptions (
        title, department, location, employment_type, experience_level,
        description, salary, status, required_skills, preferred_skills,
        responsibilities, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      data.title || '',
      data.department || null,
      data.location || null,
      data.employmentType || null,
      data.experienceLevel || null,
      data.description || '',
      data.salary || null,
      data.status || 'active',
      JSON.stringify(data.requiredSkills || []),
      JSON.stringify(data.preferredSkills || []),
      data.responsibilities || null,
      now,
      now
    );

    const jd: JobDescription = {
      id: result.lastInsertRowid as number,
      title: data.title || '',
      department: data.department,
      location: data.location,
      employmentType: data.employmentType,
      experienceLevel: data.experienceLevel,
      description: data.description || '',
      salary: data.salary,
      status: data.status || 'active',
      requiredSkills: data.requiredSkills,
      preferredSkills: data.preferredSkills,
      responsibilities: data.responsibilities,
      createdAt: now,
      updatedAt: now,
    };

    return jd;
  }

  getAllJobDescriptions(): JobDescription[] {
    const stmt = this.db.prepare('SELECT * FROM job_descriptions ORDER BY created_at DESC');
    const rows = stmt.all() as any[];
    return rows.map(this.deserializeJobDescription);
  }

  getJobDescriptionById(id: number): JobDescription | null {
    const stmt = this.db.prepare('SELECT * FROM job_descriptions WHERE id = ?');
    const row = stmt.get(id) as any;
    return row ? this.deserializeJobDescription(row) : null;
  }

  updateJobDescription(id: number, data: Partial<JobDescription>): boolean {
    const now = Date.now();
    const updates: string[] = [];
    const values: any[] = [];

    Object.keys(data).forEach((key) => {
      if (key !== 'id' && key !== 'createdAt' && key !== 'created_at') {
        const value = (data as any)[key];
        // Convert camelCase to snake_case for database columns
        const dbKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
        
        if (Array.isArray(value)) {
          updates.push(`${dbKey} = ?`);
          values.push(JSON.stringify(value));
        } else {
          updates.push(`${dbKey} = ?`);
          values.push(value);
        }
      }
    });

    updates.push('updated_at = ?');
    values.push(now);
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE job_descriptions SET ${updates.join(', ')} WHERE id = ?
    `);

    const result = stmt.run(...values);
    return result.changes > 0;
  }

  deleteJobDescription(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM job_descriptions WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  // Interview CRUD operations
  createInterview(data: Partial<Interview>): Interview {
    const now = new Date().toISOString();
    const interview: Interview = {
      id: this.generateId(),
      candidateId: data.candidateId || '',
      jobDescriptionId: data.jobDescriptionId || '',
      status: data.status || 'scheduled',
      createdAt: now,
      updatedAt: now,
    };

    const stmt = this.db.prepare(`
      INSERT INTO interviews (
        id, candidateId, jobDescriptionId, status, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      interview.id,
      interview.candidateId,
      interview.jobDescriptionId,
      interview.status,
      interview.createdAt,
      interview.updatedAt
    );

    return interview;
  }

  getInterviewsByCandidate(candidateId: string): Interview[] {
    const stmt = this.db.prepare('SELECT * FROM interviews WHERE candidateId = ? ORDER BY createdAt DESC');
    const rows = stmt.all(candidateId) as any[];
    return rows.map((row) => this.deserializeInterview(row));
  }

  updateInterview(id: string, data: Partial<Interview>): boolean {
    const now = new Date().toISOString();
    const updates: string[] = [];
    const values: any[] = [];

    Object.keys(data).forEach((key) => {
      if (key !== 'id' && key !== 'createdAt') {
        const value = (data as any)[key];
        if (Array.isArray(value) || (typeof value === 'object' && value !== null)) {
          updates.push(`${key} = ?`);
          values.push(JSON.stringify(value));
        } else {
          updates.push(`${key} = ?`);
          values.push(value);
        }
      }
    });

    updates.push('updatedAt = ?');
    values.push(now);
    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE interviews SET ${updates.join(', ')} WHERE id = ?
    `);

    const result = stmt.run(...values);
    return result.changes > 0;
  }

  // Settings operations
  getSetting(key: string): any {
    const stmt = this.db.prepare('SELECT value FROM settings WHERE key = ?');
    const row = stmt.get(key) as any;
    return row ? JSON.parse(row.value) : null;
  }

  setSetting(key: string, value: any): void {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO settings (key, value, updatedAt)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = ?, updatedAt = ?
    `);
    const valueStr = JSON.stringify(value);
    stmt.run(key, valueStr, now, valueStr, now);
  }

  // Helper methods
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private extractUserIdFromApplicationId(applicationId: string): string | null {
    if (!applicationId || !applicationId.startsWith('app-')) {
      return null;
    }

    const segments = applicationId.split('-');
    // app + userId segments + jobId + timestamp => minimum 4 segments
    if (segments.length < 4) {
      return null;
    }

    segments.shift(); // remove 'app'
    segments.pop(); // remove timestamp
    segments.pop(); // remove jobId
    const userId = segments.join('-');
    return userId || null;
  }

  private resolveCandidateUserId(candidate: Candidate): string | null {
    if (candidate.candidateUserId) {
      return candidate.candidateUserId;
    }

    const inferred = this.extractUserIdFromApplicationId(candidate.id);
    return inferred;
  }

  private deserializeCandidate(row: any): Candidate {
    const candidateUserId = row.candidateUserId || this.extractUserIdFromApplicationId(row.id);
    return {
      ...row,
      resumePath: row.resumePath || row.resume_path || undefined,
      skills: row.skills ? (typeof row.skills === 'string' ? JSON.parse(row.skills) : row.skills) : undefined,
      experience: row.experience ? (typeof row.experience === 'string' && row.experience.startsWith('[') ? JSON.parse(row.experience) : row.experience) : undefined,
      education: row.education ? (typeof row.education === 'string' && row.education.startsWith('[') ? JSON.parse(row.education) : row.education) : undefined,
      projects: row.projects ? (typeof row.projects === 'string' ? JSON.parse(row.projects) : row.projects) : undefined,
      candidateUserId: candidateUserId || undefined,
      offerStatus: row.offerStatus || 'none',
      offerExtendedAt: row.offerExtendedAt || null,
      offerAcceptedAt: row.offerAcceptedAt || null,
    };
  }

  private deserializeJobDescription(row: any): JobDescription {
    return {
      id: row.id,
      title: row.title,
      department: row.department,
      location: row.location,
      employmentType: row.employment_type,
      experienceLevel: row.experience_level,
      description: row.description,
      salary: row.salary,
      status: row.status,
      requiredSkills: row.required_skills ? JSON.parse(row.required_skills) : [],
      preferredSkills: row.preferred_skills ? JSON.parse(row.preferred_skills) : [],
      responsibilities: row.responsibilities,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  private deserializeInterview(row: any): Interview {
    return {
      id: row.id,
      candidateId: row.candidateId || row.candidate_id,
      jobDescriptionId: row.jobDescriptionId || row.job_description_id,
      status: row.status,
      questions: row.questions ? JSON.parse(row.questions) : undefined,
      answers: row.answers ? JSON.parse(row.answers) : undefined,
      technicalScore: row.technicalScore ?? row.technical_score,
      behavioralScore: row.behavioralScore ?? row.behavioral_score,
      confidenceScore: row.confidenceScore ?? row.confidence_score,
      overallScore: row.overallScore ?? row.overall_score,
      scheduledAt: row.scheduledAt
        ? row.scheduledAt
        : row.scheduled_for
        ? new Date(row.scheduled_for).toISOString()
        : undefined,
      scheduledSource: row.scheduledSource || row.scheduled_source,
      createdAt: row.createdAt || row.created_at,
      updatedAt: row.updatedAt || row.updated_at,
    };
  }

  // Seed sample job descriptions
  seedJobDescriptions(): number {
    const jobDescriptions = [
      {
        title: 'Senior Full Stack Developer',
        department: 'Engineering',
        location: 'Remote',
        employmentType: 'Full-time',
        experienceLevel: 'Senior',
        description: `We are seeking a Senior Full Stack Developer to join our growing engineering team. 

**Responsibilities:**
- Design and develop scalable web applications using React, Node.js, and TypeScript
- Build RESTful APIs and microservices architecture
- Work with PostgreSQL and MongoDB databases
- Implement CI/CD pipelines using Docker and Kubernetes
- Collaborate with product managers and designers
- Mentor junior developers and conduct code reviews
- Optimize application performance and security

**Required Skills:**
- 5+ years of experience in full stack development
- Expert knowledge of JavaScript, TypeScript, React, and Node.js
- Strong experience with SQL and NoSQL databases
- Experience with AWS, Docker, and Kubernetes
- Knowledge of REST APIs and GraphQL
- Git version control and agile methodologies
- Strong problem-solving and communication skills

**Nice to have:**
- Experience with Next.js or other SSR frameworks
- Knowledge of Python or Go
- Experience with microservices architecture
- Understanding of DevOps practices`,
        salary: '$120,000 - $160,000',
        status: 'active',
        requiredSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS', 'Git', 'REST'],
      },
      {
        title: 'Frontend Developer (React)',
        department: 'Engineering',
        location: 'New York, NY',
        employmentType: 'Full-time',
        experienceLevel: 'Mid-level',
        description: `Join our team as a Frontend Developer and help build beautiful, responsive web applications.

**Responsibilities:**
- Develop user-facing features using React and TypeScript
- Build reusable components and front-end libraries
- Optimize applications for maximum speed and scalability
- Collaborate with UX/UI designers to implement pixel-perfect designs
- Ensure cross-browser compatibility
- Write clean, maintainable code with proper documentation
- Participate in code reviews and team meetings

**Required Skills:**
- 3+ years of experience with React and modern JavaScript
- Strong proficiency in HTML5, CSS3, and responsive design
- Experience with state management (Redux, Context API)
- Knowledge of RESTful APIs and async programming
- Familiarity with Git and version control
- Understanding of web performance optimization
- Strong attention to detail and design

**Nice to have:**
- Experience with React Native
- Knowledge of testing frameworks (Jest, React Testing Library)
- Familiarity with design systems
- Experience with GraphQL`,
        salary: '$90,000 - $120,000',
        status: 'active',
        requiredSkills: ['React', 'TypeScript', 'JavaScript', 'HTML', 'CSS', 'Redux', 'Git', 'REST'],
      },
      {
        title: 'DevOps Engineer',
        department: 'Infrastructure',
        location: 'San Francisco, CA',
        employmentType: 'Full-time',
        experienceLevel: 'Senior',
        description: `We're looking for an experienced DevOps Engineer to help scale our infrastructure.

**Responsibilities:**
- Design and maintain CI/CD pipelines
- Manage cloud infrastructure on AWS/Azure/GCP
- Implement infrastructure as code using Terraform
- Configure and optimize Kubernetes clusters
- Monitor system performance and troubleshoot issues
- Implement security best practices
- Automate deployment processes
- Collaborate with development teams

**Required Skills:**
- 4+ years of experience in DevOps or Site Reliability Engineering
- Strong knowledge of AWS, Azure, or GCP
- Experience with Docker and Kubernetes
- Proficiency in scripting (Python, Bash, or Go)
- Experience with CI/CD tools (Jenkins, GitLab CI, GitHub Actions)
- Knowledge of Infrastructure as Code (Terraform, CloudFormation)
- Understanding of networking and security
- Experience with monitoring tools (Prometheus, Grafana, ELK)

**Nice to have:**
- AWS/Azure/GCP certifications
- Experience with service mesh (Istio, Linkerd)
- Knowledge of database administration
- Experience with configuration management (Ansible, Chef)`,
        salary: '$130,000 - $170,000',
        status: 'active',
        requiredSkills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'Python', 'CI/CD', 'Git', 'Linux'],
      },
      {
        title: 'Backend Developer (Python)',
        department: 'Engineering',
        location: 'Austin, TX',
        employmentType: 'Full-time',
        experienceLevel: 'Mid-level',
        description: `Join our backend team to build robust and scalable server-side applications.

**Responsibilities:**
- Develop RESTful APIs using Python and Django/Flask
- Design and optimize database schemas
- Implement authentication and authorization systems
- Write unit and integration tests
- Optimize application performance and query efficiency
- Integrate with third-party services and APIs
- Participate in architectural decisions
- Document APIs and technical specifications

**Required Skills:**
- 3+ years of experience with Python development
- Strong knowledge of Django or Flask frameworks
- Experience with PostgreSQL or MySQL
- Understanding of REST API design principles
- Knowledge of authentication methods (JWT, OAuth)
- Experience with Git and code collaboration
- Understanding of software design patterns
- Strong debugging and problem-solving skills

**Nice to have:**
- Experience with FastAPI or other async frameworks
- Knowledge of Redis or other caching solutions
- Experience with message queues (RabbitMQ, Kafka)
- Familiarity with GraphQL`,
        salary: '$95,000 - $125,000',
        status: 'active',
        requiredSkills: ['Python', 'Django', 'PostgreSQL', 'REST', 'Git', 'SQL', 'API'],
      },
      {
        title: 'Mobile Developer (React Native)',
        department: 'Engineering',
        location: 'Remote',
        employmentType: 'Full-time',
        experienceLevel: 'Mid-level',
        description: `We're seeking a Mobile Developer to build cross-platform mobile applications.

**Responsibilities:**
- Develop mobile applications using React Native
- Build reusable components and libraries
- Integrate with native modules when needed
- Implement push notifications and deep linking
- Optimize app performance and bundle size
- Work with REST APIs and GraphQL
- Submit apps to App Store and Play Store
- Debug and fix issues across iOS and Android

**Required Skills:**
- 3+ years of experience with React Native
- Strong knowledge of JavaScript/TypeScript
- Experience with iOS and Android development
- Understanding of mobile UI/UX best practices
- Knowledge of state management (Redux, MobX)
- Experience with native modules and third-party libraries
- Familiarity with App Store and Play Store submission
- Strong debugging skills

**Nice to have:**
- Native iOS (Swift) or Android (Kotlin) experience
- Experience with Expo
- Knowledge of mobile testing frameworks
- Experience with CodePush or OTA updates`,
        salary: '$100,000 - $135,000',
        status: 'active',
        requiredSkills: ['React Native', 'JavaScript', 'TypeScript', 'React', 'Redux', 'Git', 'REST'],
      },
      {
        title: 'Data Engineer',
        department: 'Data',
        location: 'Seattle, WA',
        employmentType: 'Full-time',
        experienceLevel: 'Senior',
        description: `Join our data team to build and maintain our data infrastructure and pipelines.

**Responsibilities:**
- Design and build data pipelines and ETL processes
- Develop and maintain data warehouses
- Optimize data storage and retrieval
- Implement data quality checks and monitoring
- Work with big data technologies (Spark, Hadoop)
- Collaborate with data scientists and analysts
- Ensure data security and compliance
- Document data models and processes

**Required Skills:**
- 4+ years of experience in data engineering
- Strong knowledge of SQL and database design
- Experience with Python or Scala
- Knowledge of data warehousing (Snowflake, Redshift, BigQuery)
- Experience with ETL tools and frameworks
- Understanding of data modeling and schema design
- Experience with cloud platforms (AWS, GCP, Azure)
- Strong problem-solving and analytical skills

**Nice to have:**
- Experience with Apache Spark or Flink
- Knowledge of streaming technologies (Kafka, Kinesis)
- Experience with dbt or other data transformation tools
- Familiarity with machine learning pipelines`,
        salary: '$125,000 - $165,000',
        status: 'active',
        requiredSkills: ['Python', 'SQL', 'AWS', 'Spark', 'ETL', 'Snowflake', 'PostgreSQL'],
      },
      {
        title: 'Product Manager',
        department: 'Product',
        location: 'Boston, MA',
        employmentType: 'Full-time',
        experienceLevel: 'Senior',
        description: `We're looking for a Senior Product Manager to lead our product development efforts.

**Responsibilities:**
- Define product vision and roadmap
- Gather and prioritize product requirements
- Work closely with engineering, design, and stakeholders
- Conduct user research and analyze metrics
- Write detailed product specifications
- Lead sprint planning and prioritization
- Monitor product performance and iterate
- Present product updates to leadership

**Required Skills:**
- 5+ years of product management experience
- Strong understanding of agile methodologies
- Experience with product analytics tools
- Excellent communication and presentation skills
- Data-driven decision making
- Strong prioritization and time management
- Experience with B2B or SaaS products
- Technical background or strong technical aptitude

**Nice to have:**
- MBA or equivalent experience
- Experience with design tools (Figma, Sketch)
- Knowledge of SQL or data analysis
- Experience in the recruitment or HR tech industry`,
        salary: '$130,000 - $170,000',
        status: 'active',
        requiredSkills: ['Product Management', 'Agile', 'Analytics', 'Communication', 'Roadmap'],
      },
      {
        title: 'UX/UI Designer',
        department: 'Design',
        location: 'Remote',
        employmentType: 'Full-time',
        experienceLevel: 'Mid-level',
        description: `Join our design team to create beautiful and intuitive user experiences.

**Responsibilities:**
- Design user interfaces for web and mobile applications
- Create wireframes, prototypes, and high-fidelity mockups
- Conduct user research and usability testing
- Develop and maintain design systems
- Collaborate with product managers and developers
- Present designs and gather feedback
- Ensure designs are accessible and responsive
- Stay updated with design trends and best practices

**Required Skills:**
- 3+ years of UX/UI design experience
- Expert knowledge of Figma or Sketch
- Strong portfolio demonstrating design process
- Understanding of user-centered design principles
- Experience with prototyping and user testing
- Knowledge of responsive and mobile design
- Strong visual design skills
- Excellent communication and collaboration

**Nice to have:**
- Experience with design systems
- Knowledge of HTML/CSS
- Experience with animation and micro-interactions
- Familiarity with accessibility standards (WCAG)`,
        salary: '$85,000 - $115,000',
        status: 'active',
        requiredSkills: ['Figma', 'UI Design', 'UX Design', 'Prototyping', 'User Research'],
      },
    ];

    const stmt = this.db.prepare(`
      INSERT INTO job_descriptions (
        title, department, location, employment_type, experience_level,
        description, salary, status, required_skills, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = Date.now();
    let insertedCount = 0;

    jobDescriptions.forEach((jd) => {
      try {
        stmt.run(
          jd.title,
          jd.department,
          jd.location,
          jd.employmentType,
          jd.experienceLevel,
          jd.description,
          jd.salary,
          jd.status,
          JSON.stringify(jd.requiredSkills),
          now,
          now
        );
        insertedCount++;
      } catch (error: any) {
        console.error(`Failed to create ${jd.title}:`, error.message);
      }
    });
    
    // Seed default users
    this.seedDefaultUsers();

    return insertedCount;
  }

  private seedDefaultUsers(): void {
    const crypto = require('crypto');
    
    const defaultUsers = [
      {
        id: 'admin-001',
        username: 'admin',
        email: 'admin@quickscreening.com',
        password: 'admin123', // Will be hashed
        role: 'admin',
        fullName: 'System Administrator',
      },
      {
        id: 'recruiter-001',
        username: 'recruiter',
        email: 'recruiter@quickscreening.com',
        password: 'recruiter123',
        role: 'recruiter',
        fullName: 'Demo Recruiter',
      },
    ];

    const stmt = this.db.prepare(`
      INSERT OR IGNORE INTO users (
        id, username, email, password_hash, role, full_name, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = new Date().toISOString();
    let insertedCount = 0;

    defaultUsers.forEach((user) => {
      // Hash password using SHA-256
      const hash = crypto.createHash('sha256').update(user.password).digest('hex');
      console.log(`Seeding user ${user.username}: password="${user.password}" -> hash="${hash}"`);
      
      try {
        stmt.run(
          user.id,
          user.username,
          user.email,
          hash,
          user.role,
          user.fullName,
          now,
          now
        );
        insertedCount++;
      } catch (error) {
        // Ignore if already exists
      }

      // Always enforce correct demo credentials and metadata (repair previous bad seeds)
      try {
        const updateStmt = this.db.prepare(`
          UPDATE users
          SET password_hash = ?, role = ?, email = ?, full_name = ?, updated_at = ?
          WHERE username = ?
        `);
        updateStmt.run(hash, user.role, user.email, user.fullName, now, user.username);
      } catch (error) {
        // Ignore update errors; non-fatal
      }
    });

    if (insertedCount > 0) {
      console.log(`Seeded ${insertedCount} default users (admin/admin123, recruiter/recruiter123)`);
    }
  }

  // User authentication methods
  createUser(username: string, email: string, password: string, role: string, fullName?: string): any {
    const crypto = require('crypto');
    const id = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    const now = new Date().toISOString();

    const stmt = this.db.prepare(`
      INSERT INTO users (id, username, email, password_hash, role, full_name, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    try {
      stmt.run(id, username, email, passwordHash, role, fullName, now, now);
      return { success: true, userId: id };
    } catch (error: any) {
      if (error.message.includes('UNIQUE')) {
        return { success: false, error: 'Username or email already exists' };
      }
      return { success: false, error: error.message };
    }
  }

  resetPassword(username: string, email: string, newPassword: string): any {
    const crypto = require('crypto');
    
    // Verify user exists with matching username and email
    const checkStmt = this.db.prepare(`
      SELECT id FROM users WHERE username = ? AND email = ?
    `);
    const user = checkStmt.get(username, email) as any;
    
    if (!user) {
      return { success: false, error: 'Username and email do not match' };
    }
    
    // Hash new password
    const passwordHash = crypto.createHash('sha256').update(newPassword).digest('hex');
    const now = new Date().toISOString();
    
    // Update password
    const updateStmt = this.db.prepare(`
      UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?
    `);
    
    try {
      updateStmt.run(passwordHash, now, user.id);
      console.log(`Password reset successful for user: ${username}`);
      return { success: true };
    } catch (error: any) {
      console.error('Password reset error:', error);
      return { success: false, error: 'Failed to reset password' };
    }
  }

  authenticateUser(username: string, password: string): any {
    const crypto = require('crypto');
    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    console.log(`\n=== LOGIN ATTEMPT ===`);
    console.log(`Username: "${username}"`);
    console.log(`Password length: ${password.length}`);
    console.log(`Generated hash: ${passwordHash}`);

    // First check if username exists
    const checkStmt = this.db.prepare(`SELECT username, password_hash, role, full_name FROM users WHERE username = ?`);
    const dbUser = checkStmt.get(username) as any;
    
    if (!dbUser) {
      console.log(`❌ No user found with username: "${username}"`);
      console.log(`Available usernames in DB:`);
      const allUsers = this.db.prepare('SELECT username FROM users').all() as any[];
      allUsers.forEach(u => console.log(`  - "${u.username}"`));
      return { success: false, error: 'Username or password is incorrect' };
    }
    
    console.log(`✓ User found: ${dbUser.username} (${dbUser.role})`);
    console.log(`DB hash:   ${dbUser.password_hash}`);
    console.log(`Your hash: ${passwordHash}`);
    console.log(`Match: ${dbUser.password_hash === passwordHash ? '✓ YES' : '❌ NO'}`);

    const stmt = this.db.prepare(`
      SELECT id, username, email, role, full_name, created_at
      FROM users
      WHERE username = ? AND password_hash = ?
    `);

    const user = stmt.get(username, passwordHash) as any;

    if (user) {
      // Update last login
      const updateStmt = this.db.prepare(`
        UPDATE users SET last_login = ? WHERE id = ?
      `);
      updateStmt.run(new Date().toISOString(), user.id);

      return {
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          fullName: user.full_name,
          createdAt: user.created_at,
        },
      };
    }

    return { success: false, error: 'Invalid username or password' };
  }

  getUserByUsername(username: string): any {
    const stmt = this.db.prepare(`
      SELECT id, username, email, role, full_name, created_at, last_login
      FROM users
      WHERE username = ?
    `);

    return stmt.get(username);
  }

  getUserById(userId: string): any {
    const stmt = this.db.prepare(`
      SELECT id, username, email, role, full_name, created_at, last_login
      FROM users
      WHERE id = ?
    `);

    return stmt.get(userId);
  }

  getDatabase(): Database.Database {
    return this.db;
  }

  close(): void {
    this.db.close();
  }
}
