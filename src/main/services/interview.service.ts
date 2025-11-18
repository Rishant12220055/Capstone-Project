import Database from 'better-sqlite3';
import { OpenRouterService } from './openrouter.service';

export interface InterviewQuestion {
  id: string;
  type: 'technical' | 'behavioral' | 'situational';
  question: string;
  expectedKeywords: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
}

export interface InterviewAnswer {
  questionId: string;
  transcript: string;
  duration: number;
  confidence: number;
  technicalScore: number;
  keywords: string[];
  timestamp: number;
}

export interface Interview {
  id: number;
  candidateId: string;
  jobDescriptionId: number;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
  overallScore: number;
  technicalScore: number;
  behavioralScore: number;
  confidenceScore: number;
  startTime?: number | null;
  endTime?: number;
  notes: string;
  scheduledFor?: number | null;
  scheduledSource?: 'auto' | 'manual' | 'batch';
  createdAt: number;
  updatedAt: number;
}

export class InterviewService {
  private db: Database.Database;
  private openRouterService: OpenRouterService;

  constructor(db: Database.Database, openRouterApiKey?: string) {
    this.db = db;
    this.openRouterService = new OpenRouterService(openRouterApiKey);
  }

  // Generate adaptive questions based on JD and candidate profile
  async generateQuestions(jobDescription: any, candidateProfile: any): Promise<InterviewQuestion[]> {
    // Try to generate AI questions first
    const aiQuestions = await this.generateAIQuestions(jobDescription, candidateProfile);
    
    if (aiQuestions.length > 0) {
      console.log(`Using ${aiQuestions.length} AI-generated questions`);
      return aiQuestions;
    }
    
    // Fallback to standard questions if AI fails
    console.log('Using standard question bank (AI unavailable)');
    return this.generateStandardQuestions(jobDescription, candidateProfile);
  }

  // Generate questions using OpenRouter AI
  private async generateAIQuestions(jobDescription: any, candidateProfile: any): Promise<InterviewQuestion[]> {
    try {
      const requiredSkills = this.extractSkills(jobDescription.description);
      
      const aiQuestions = await this.openRouterService.generateInterviewQuestions(
        jobDescription.title,
        jobDescription.description,
        requiredSkills,
        candidateProfile?.name
      );

      if (!aiQuestions || aiQuestions.length === 0) {
        return [];
      }

      // Convert AI questions to Interview Questions format with IDs
      return aiQuestions.map((q, index) => ({
        id: `ai_${q.type}_${index + 1}`,
        type: q.type,
        question: q.question,
        expectedKeywords: q.expectedKeywords,
        difficulty: q.difficulty,
        category: q.category
      }));

    } catch (error) {
      console.error('Failed to generate AI questions:', error);
      return [];
    }
  }

  // Standard question generation (fallback)
  private generateStandardQuestions(jobDescription: any, _candidateProfile: any): InterviewQuestion[] {
    const questions: InterviewQuestion[] = [];
    
    // Extract required skills from JD
    const requiredSkills = this.extractSkills(jobDescription.description);
    
    // Technical questions based on required skills
    requiredSkills.slice(0, 5).forEach((skill, index) => {
      questions.push({
        id: `tech_${index + 1}`,
        type: 'technical',
        question: this.generateTechnicalQuestion(skill),
        expectedKeywords: this.getTechnicalKeywords(skill),
        difficulty: 'medium',
        category: skill,
      });
    });

    // Behavioral questions - randomize selection
    const allBehavioralQuestions = [
      {
        id: 'behav_1',
        type: 'behavioral' as const,
        question: 'Tell me about a time when you had to work under pressure to meet a tight deadline.',
        expectedKeywords: ['deadline', 'pressure', 'priority', 'manage', 'success', 'team', 'planning'],
        difficulty: 'medium' as const,
        category: 'stress_management',
      },
      {
        id: 'behav_2',
        type: 'behavioral' as const,
        question: 'Describe a situation where you had to resolve a conflict within your team.',
        expectedKeywords: ['conflict', 'resolution', 'communication', 'team', 'solution', 'compromise'],
        difficulty: 'medium' as const,
        category: 'conflict_resolution',
      },
      {
        id: 'behav_3',
        type: 'behavioral' as const,
        question: 'Give me an example of when you showed leadership skills.',
        expectedKeywords: ['leadership', 'team', 'initiative', 'responsibility', 'guide', 'mentor', 'decision'],
        difficulty: 'medium' as const,
        category: 'leadership',
      },
      {
        id: 'behav_4',
        type: 'behavioral' as const,
        question: 'Tell me about a time when you failed at something. How did you handle it?',
        expectedKeywords: ['failure', 'learn', 'improve', 'mistake', 'growth', 'reflection', 'resilience'],
        difficulty: 'medium' as const,
        category: 'learning_from_failure',
      },
      {
        id: 'behav_5',
        type: 'behavioral' as const,
        question: 'Describe a situation where you had to learn a new technology quickly.',
        expectedKeywords: ['learn', 'adapt', 'research', 'practice', 'documentation', 'implement'],
        difficulty: 'medium' as const,
        category: 'adaptability',
      },
      {
        id: 'behav_6',
        type: 'behavioral' as const,
        question: 'Tell me about a time when you had to disagree with your manager or team.',
        expectedKeywords: ['disagree', 'communicate', 'perspective', 'professional', 'resolve', 'respect'],
        difficulty: 'medium' as const,
        category: 'communication',
      },
      {
        id: 'behav_7',
        type: 'behavioral' as const,
        question: 'Give an example of when you went above and beyond in your work.',
        expectedKeywords: ['initiative', 'extra', 'exceed', 'dedication', 'impact', 'proactive'],
        difficulty: 'medium' as const,
        category: 'dedication',
      },
      {
        id: 'behav_8',
        type: 'behavioral' as const,
        question: 'Describe a time when you had to collaborate with difficult stakeholders.',
        expectedKeywords: ['stakeholder', 'difficult', 'navigate', 'patience', 'understanding', 'deliver'],
        difficulty: 'medium' as const,
        category: 'stakeholder_management',
      },
    ];

    // Randomly select 3 behavioral questions
    const shuffled = allBehavioralQuestions.sort(() => Math.random() - 0.5);
    const selectedBehavioral = shuffled.slice(0, 3).map((q, idx) => ({
      ...q,
      id: `behav_${idx + 1}`
    }));

    questions.push(...selectedBehavioral);

    // Situational question
    questions.push({
      id: 'sit_1',
      type: 'situational',
      question: `How would you approach ${jobDescription.title} if you encountered a critical bug in production?`,
      expectedKeywords: ['debug', 'investigate', 'fix', 'test', 'deploy', 'monitor', 'communicate'],
      difficulty: 'hard',
      category: 'problem_solving',
    });

    return questions;
  }

  private generateTechnicalQuestion(skill: string): string {
    const questionTemplates: { [key: string]: string[] } = {
      'JavaScript': [
        'Explain the concept of closures in JavaScript and provide a practical use case.',
        'What is the difference between var, let, and const in JavaScript?',
        'How does prototypal inheritance work in JavaScript?',
        'Explain event delegation and why it is useful.',
        'What are Promises and how do they help with asynchronous programming?',
        'Explain the difference between == and === in JavaScript.',
        'What is the purpose of async/await and how does it improve code readability?'
      ],
      'Python': [
        'What are Python decorators and how would you use them in a real-world application?',
        'Explain the difference between a list and a tuple in Python.',
        'What is a generator in Python and when would you use it?',
        'How does Python handle memory management and garbage collection?',
        'Explain the concept of list comprehensions with an example.',
        'What are context managers in Python and why are they useful?',
        'Describe the difference between deep copy and shallow copy.'
      ],
      'React': [
        'Explain the difference between controlled and uncontrolled components in React.',
        'What are React hooks and how do they improve functional components?',
        'How does the Virtual DOM work in React?',
        'Explain the component lifecycle in React.',
        'What is Redux and when should you use it?',
        'How would you optimize performance in a React application?',
        'Explain the concept of props drilling and how to avoid it.'
      ],
      'Node.js': [
        'How does the event loop work in Node.js and why is it important?',
        'Explain the difference between synchronous and asynchronous code in Node.js.',
        'What are streams in Node.js and when would you use them?',
        'How do you handle errors in Node.js applications?',
        'Explain the purpose of middleware in Express.js.',
        'What is clustering in Node.js and how does it improve performance?',
        'How would you secure a Node.js REST API?'
      ],
      'TypeScript': [
        'What are the benefits of using TypeScript over JavaScript in large applications?',
        'Explain the difference between interfaces and types in TypeScript.',
        'What are generics in TypeScript and how do they work?',
        'How does TypeScript handle null and undefined values?',
        'Explain type guards and type assertions in TypeScript.',
        'What are utility types in TypeScript? Give some examples.',
        'How would you configure TypeScript for a new project?'
      ],
      'SQL': [
        'Explain the difference between INNER JOIN and LEFT JOIN with an example.',
        'What are database indexes and how do they improve query performance?',
        'Explain the concept of database normalization.',
        'What is the difference between WHERE and HAVING clauses?',
        'How would you optimize a slow SQL query?',
        'Explain ACID properties in database transactions.',
        'What are stored procedures and when would you use them?'
      ],
      'Git': [
        'Describe your workflow for collaborating with a team using Git.',
        'How do you resolve merge conflicts in Git?',
        'Explain the difference between git merge and git rebase.',
        'What is the purpose of .gitignore files?',
        'How would you undo a commit in Git?',
        'Explain git branching strategies for team projects.',
        'What is the difference between git fetch and git pull?'
      ],
      'REST': [
        'What are the key principles of RESTful API design?',
        'Explain the different HTTP methods and their purposes.',
        'How would you version a REST API?',
        'What is the difference between PUT and PATCH requests?',
        'How do you handle authentication in REST APIs?',
        'Explain status codes and when to use them.',
        'What are best practices for REST API error handling?'
      ],
      'Docker': [
        'Explain the difference between Docker containers and virtual machines.',
        'What is a Dockerfile and what are its main components?',
        'How do you manage multiple containers with Docker Compose?',
        'Explain Docker volumes and their use cases.',
        'What are Docker layers and how do they affect image size?',
        'How would you optimize a Docker image for production?',
        'Explain the difference between Docker images and containers.'
      ],
      'AWS': [
        'What AWS services would you use to deploy a scalable web application?',
        'Explain the difference between EC2 and Lambda.',
        'How would you design a highly available architecture on AWS?',
        'What is S3 and what are its use cases?',
        'Explain VPC and its components in AWS.',
        'How do you manage security in AWS?',
        'What is CloudFormation and why is it useful?'
      ],
    };

    const questions = questionTemplates[skill];
    if (questions && questions.length > 0) {
      // Return random question from the array
      return questions[Math.floor(Math.random() * questions.length)];
    }
    
    return `What is your experience with ${skill} and how have you used it in your projects?`;
  }

  private getTechnicalKeywords(skill: string): string[] {
    const keywordMap: { [key: string]: string[] } = {
      'JavaScript': ['closure', 'scope', 'function', 'variable', 'lexical', 'private', 'encapsulation'],
      'Python': ['decorator', 'function', 'wrapper', 'metadata', 'syntax', '@'],
      'React': ['controlled', 'uncontrolled', 'state', 'props', 'ref', 'component', 'form'],
      'Node.js': ['event loop', 'asynchronous', 'callback', 'queue', 'non-blocking', 'single-threaded'],
      'TypeScript': ['type safety', 'interface', 'compile', 'error', 'IDE', 'maintainability'],
      'SQL': ['join', 'inner', 'left', 'table', 'null', 'match', 'query'],
      'Git': ['branch', 'merge', 'commit', 'pull request', 'conflict', 'repository'],
      'REST': ['HTTP', 'resource', 'stateless', 'CRUD', 'endpoint', 'status code'],
      'Docker': ['container', 'image', 'lightweight', 'isolation', 'VM', 'resource'],
      'AWS': ['EC2', 'S3', 'RDS', 'Lambda', 'CloudFront', 'scalability'],
    };

    return keywordMap[skill] || [skill.toLowerCase()];
  }

  private extractSkills(description: string): string[] {
    const skillKeywords = [
      'JavaScript', 'Python', 'Java', 'C++', 'C#', 'Ruby', 'PHP', 'Go', 'Rust', 'Swift',
      'React', 'Angular', 'Vue', 'Node.js', 'Express', 'Django', 'Flask', 'Spring',
      'SQL', 'MongoDB', 'PostgreSQL', 'MySQL', 'Redis', 'Elasticsearch',
      'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'CI/CD', 'Git',
      'REST', 'GraphQL', 'Microservices', 'API', 'TypeScript'
    ];

    return skillKeywords.filter(skill => 
      description.toLowerCase().includes(skill.toLowerCase())
    ).slice(0, 5);
  }

  // Create new interview
  async createInterview(
    candidateId: string,
    jobDescriptionId: number,
    options?: { scheduledFor?: number; scheduledSource?: 'auto' | 'manual' | 'batch' }
  ): Promise<number> {
    console.log(`Creating interview for candidateId: ${candidateId}, jobDescriptionId: ${jobDescriptionId}`);
    
    // Validate job description exists
    const jd = this.db.prepare('SELECT * FROM job_descriptions WHERE id = ?').get(jobDescriptionId) as any;
    if (!jd) {
      console.error(`Job description with ID ${jobDescriptionId} not found`);
      throw new Error(`Job description with ID ${jobDescriptionId} not found`);
    }
    
    // Validate candidate exists
    const candidate = this.db.prepare('SELECT * FROM candidates WHERE id = ?').get(candidateId) as any;
    if (!candidate) {
      console.error(`Candidate with ID ${candidateId} not found`);
      throw new Error(`Candidate with ID ${candidateId} not found`);
    }

    console.log(`Found candidate: ${candidate.name}, Found JD: ${jd.title}`);

    // Generate questions (now async with AI support)
    const questions = await this.generateQuestions(jd, candidate);

    const scheduledFor = options?.scheduledFor ?? Date.now();
    const scheduledSource = options?.scheduledSource ?? 'auto';

    const stmt = this.db.prepare(`
      INSERT INTO interviews (
        candidate_id, job_description_id, status, questions, answers,
        overall_score, technical_score, behavioral_score, confidence_score,
        start_time, notes, scheduled_for, scheduled_source, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = Date.now();
    const result = stmt.run(
      candidateId,
      jobDescriptionId,
      'scheduled',
      JSON.stringify(questions),
      JSON.stringify([]),
      0,
      0,
      0,
      0,
      null,
      '',
      scheduledFor,
      scheduledSource,
      now,
      now
    );

    return result.lastInsertRowid as number;
  }

  async createInterviewsBulk(
    candidateIds: string[],
    jobDescriptionId: number,
    options?: { scheduledFor?: number; scheduledSource?: 'auto' | 'manual' | 'batch' }
  ): Promise<number[]> {
    const created: number[] = [];
    for (const candidateId of candidateIds) {
      const interviewId = await this.createInterview(candidateId, jobDescriptionId, options);
      created.push(interviewId);
    }
    return created;
  }

  // Start interview
  startInterview(interviewId: number): void {
    const stmt = this.db.prepare(`
      UPDATE interviews 
      SET status = 'in-progress', start_time = ?, updated_at = ?
      WHERE id = ?
    `);
    
    const now = Date.now();
    stmt.run(now, now, interviewId);
  }

  // Save answer
  saveAnswer(interviewId: number, answer: InterviewAnswer): void {
    const interview = this.db.prepare('SELECT answers FROM interviews WHERE id = ?').get(interviewId) as any;
    const answers: InterviewAnswer[] = JSON.parse(interview.answers || '[]');
    answers.push(answer);

    const stmt = this.db.prepare(`
      UPDATE interviews 
      SET answers = ?, updated_at = ?
      WHERE id = ?
    `);

    stmt.run(JSON.stringify(answers), Date.now(), interviewId);
  }

  // Complete interview and calculate scores
  completeInterview(interviewId: number): void {
    const interview = this.db.prepare(`
      SELECT * FROM interviews WHERE id = ?
    `).get(interviewId) as any;

    const questions: InterviewQuestion[] = JSON.parse(interview.questions);
    const answers: InterviewAnswer[] = JSON.parse(interview.answers);

    // Calculate scores
    const technicalScore = this.calculateTechnicalScore(questions, answers);
    const behavioralScore = this.calculateBehavioralScore(questions, answers);
    const confidenceScore = this.calculateConfidenceScore(answers);
    const overallScore = (technicalScore * 0.5) + (behavioralScore * 0.3) + (confidenceScore * 0.2);

    const stmt = this.db.prepare(`
      UPDATE interviews 
      SET status = 'completed',
          end_time = ?,
          overall_score = ?,
          technical_score = ?,
          behavioral_score = ?,
          confidence_score = ?,
          updated_at = ?
      WHERE id = ?
    `);

    const now = Date.now();
    stmt.run(now, overallScore, technicalScore, behavioralScore, confidenceScore, now, interviewId);
  }

  private calculateTechnicalScore(questions: InterviewQuestion[], answers: InterviewAnswer[]): number {
    const technicalQuestions = questions.filter(q => q.type === 'technical');
    if (technicalQuestions.length === 0) return 0;

    let totalScore = 0;
    technicalQuestions.forEach(question => {
      const answer = answers.find(a => a.questionId === question.id);
      if (answer) {
        totalScore += answer.technicalScore;
      }
    });

    return Math.round((totalScore / technicalQuestions.length) * 100) / 100;
  }

  private calculateBehavioralScore(questions: InterviewQuestion[], answers: InterviewAnswer[]): number {
    const behavioralQuestions = questions.filter(q => q.type === 'behavioral' || q.type === 'situational');
    if (behavioralQuestions.length === 0) return 0;

    let totalScore = 0;
    behavioralQuestions.forEach(question => {
      const answer = answers.find(a => a.questionId === question.id);
      if (answer) {
        // Score based on keyword match and response length
        const keywordMatch = answer.keywords.length / question.expectedKeywords.length;
        const lengthScore = Math.min(answer.transcript.split(' ').length / 100, 1);
        totalScore += (keywordMatch * 0.7 + lengthScore * 0.3) * 100;
      }
    });

    return Math.round((totalScore / behavioralQuestions.length) * 100) / 100;
  }

  private calculateConfidenceScore(answers: InterviewAnswer[]): number {
    if (answers.length === 0) return 0;

    const avgConfidence = answers.reduce((sum, a) => sum + a.confidence, 0) / answers.length;
    return Math.round(avgConfidence * 100) / 100;
  }

  // Get interview by ID
  getInterview(interviewId: number): Interview | null {
    const interview = this.db.prepare('SELECT * FROM interviews WHERE id = ?').get(interviewId) as any;
    if (!interview) return null;

    return {
      id: interview.id,
      candidateId: interview.candidate_id,
      jobDescriptionId: interview.job_description_id,
      status: interview.status,
      questions: JSON.parse(interview.questions || '[]'),
      answers: JSON.parse(interview.answers || '[]'),
      overallScore: interview.overall_score,
      technicalScore: interview.technical_score,
      behavioralScore: interview.behavioral_score,
      confidenceScore: interview.confidence_score,
      startTime: interview.start_time,
      endTime: interview.end_time,
      notes: interview.notes,
      scheduledFor: interview.scheduled_for,
      scheduledSource: interview.scheduled_source,
      createdAt: interview.created_at,
      updatedAt: interview.updated_at,
    };
  }

  // Get all interviews for a candidate
  getCandidateInterviews(candidateId: string): Interview[] {
    const interviews = this.db.prepare(`
      SELECT * FROM interviews WHERE candidate_id = ? ORDER BY created_at DESC
    `).all(candidateId) as any[];

    return interviews.map(interview => ({
      id: interview.id,
      candidateId: interview.candidate_id,
      jobDescriptionId: interview.job_description_id,
      status: interview.status,
      questions: JSON.parse(interview.questions || '[]'),
      answers: JSON.parse(interview.answers || '[]'),
      overallScore: interview.overall_score,
      technicalScore: interview.technical_score,
      behavioralScore: interview.behavioral_score,
      confidenceScore: interview.confidence_score,
      startTime: interview.start_time,
      endTime: interview.end_time,
      notes: interview.notes,
      scheduledFor: interview.scheduled_for,
      scheduledSource: interview.scheduled_source,
      createdAt: interview.created_at,
      updatedAt: interview.updated_at,
    }));
  }
}
