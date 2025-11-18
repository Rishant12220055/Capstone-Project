import * as fs from 'fs';
import * as path from 'path';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';

export interface ParsedResume {
  skills: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  rawText: string;
  contact?: ContactInfo;
}

export interface ExperienceItem {
  title: string;
  company: string;
  duration: string;
  description: string;
  yearsOfExperience?: number;
}

export interface EducationItem {
  degree: string;
  institution: string;
  year: string;
  field?: string;
}

export interface ProjectItem {
  title: string;
  description: string;
  technologies: string[];
}

export interface ContactInfo {
  email?: string;
  phone?: string;
  location?: string;
}

export class ResumeParserService {
  private commonSkills: Set<string>;

  constructor() {
    
    // Common technical skills database
    this.commonSkills = new Set([
      // Programming Languages
      'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'ruby', 'go', 'rust',
      'php', 'swift', 'kotlin', 'scala', 'r', 'matlab', 'perl', 'shell', 'bash',
      'c', 'cpp', 'objective-c', 'dart', 'elixir', 'haskell', 'lua', 'groovy',
      
      // Web Technologies
      'html', 'css', 'react', 'angular', 'vue', 'node.js', 'express', 'django',
      'flask', 'spring', 'asp.net', 'jquery', 'bootstrap', 'tailwind', 'sass',
      'webpack', 'vite', 'nextjs', 'nuxt', 'gatsby', 'svelte', 'ember',
      'html5', 'css3', 'less', 'stylus', 'parcel', 'rollup', 'babel',
      'reactjs', 'vuejs', 'angularjs', 'nodejs', 'expressjs',
      
      // Databases
      'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'oracle', 'sqlite',
      'dynamodb', 'cassandra', 'elasticsearch', 'firestore', 'mariadb',
      'couchdb', 'neo4j', 'influxdb', 'memcached', 'cockroachdb',
      'postgres', 'nosql', 'rdbms',
      
      // Cloud & DevOps
      'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'jenkins', 'gitlab',
      'github actions', 'terraform', 'ansible', 'circleci', 'travis ci',
      'vagrant', 'helm', 'istio', 'prometheus', 'grafana', 'datadog',
      'cloudformation', 'pulumi', 'chef', 'puppet', 'salt', 'packer',
      'k8s', 'ci/cd', 'cicd', 'devops',
      
      // AI/ML
      'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'keras',
      'scikit-learn', 'pandas', 'numpy', 'opencv', 'nlp', 'computer vision',
      'huggingface', 'transformers', 'xgboost', 'lightgbm', 'catboost',
      'neural networks', 'cnn', 'rnn', 'lstm', 'gpt', 'bert',
      'ml', 'ai', 'data science', 'reinforcement learning',
      
      // Mobile
      'android', 'ios', 'react native', 'flutter', 'xamarin', 'swift', 'kotlin',
      'swiftui', 'jetpack compose', 'cordova', 'ionic', 'nativescript',
      
      // Testing
      'testing', 'jest', 'mocha', 'junit', 'selenium', 'cypress', 'playwright',
      'pytest', 'unittest', 'testng', 'jasmine', 'karma', 'enzyme', 'react testing library',
      'tdd', 'bdd', 'unit testing', 'integration testing', 'e2e',
      
      // Tools & Methodologies
      'git', 'agile', 'scrum', 'jira', 'rest api', 'graphql', 'microservices',
      'rest', 'restful', 'api', 'json', 'xml', 'yaml', 'toml',
      'github', 'bitbucket', 'svn', 'mercurial',
      'kanban', 'waterfall', 'lean', 'safe', 'xp',
      'confluence', 'slack', 'trello', 'asana',
      
      // Data & Analytics
      'spark', 'hadoop', 'kafka', 'airflow', 'flink', 'storm',
      'tableau', 'power bi', 'looker', 'qlik', 'metabase',
      'etl', 'data warehousing', 'data pipeline', 'big data',
      'snowflake', 'redshift', 'bigquery',
      
      // Others
      'linux', 'unix', 'windows', 'macos',
      'bash', 'powershell', 'zsh',
      'vim', 'emacs', 'vscode', 'intellij', 'eclipse',
      'oauth', 'jwt', 'saml', 'ldap', 'active directory',
      'nginx', 'apache', 'tomcat', 'iis',
      'rabbitmq', 'activemq', 'zeromq',
      'grpc', 'protobuf', 'thrift', 'avro',
      'blockchain', 'ethereum', 'solidity', 'web3',
      'figma', 'sketch', 'adobe xd', 'invision', 'zeplin',
      'photoshop', 'illustrator', 'ui', 'ux', 'ui/ux',
      'design', 'prototyping', 'wireframing', 'user research',
      'product management', 'roadmap', 'analytics', 'communication',
    ]);
  }

  async parseResume(filePath: string): Promise<ParsedResume> {
    const ext = path.extname(filePath).toLowerCase();
    let rawText = '';

    if (ext === '.pdf') {
      rawText = await this.parsePDF(filePath);
    } else if (ext === '.docx' || ext === '.doc') {
      rawText = await this.parseDOCX(filePath);
    } else {
      throw new Error('Unsupported file format. Please upload PDF or DOCX files.');
    }

    return this.extractInformation(rawText);
  }

  private async parsePDF(filePath: string): Promise<string> {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdf(dataBuffer);
    return data.text;
  }

  private async parseDOCX(filePath: string): Promise<string> {
    const buffer = fs.readFileSync(filePath);
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  private extractInformation(text: string): ParsedResume {
    return {
      skills: this.extractSkills(text),
      experience: this.extractExperience(text),
      education: this.extractEducation(text),
      projects: this.extractProjects(text),
      rawText: text,
      contact: this.extractContact(text),
    };
  }

  private extractSkills(text: string): string[] {
    const textLower = text.toLowerCase();
    const foundSkills: string[] = [];
    const skillSet = new Set<string>();

    // Extract skills from common skills database - check for whole words
    this.commonSkills.forEach(skill => {
      const skillPattern = new RegExp(`\\b${skill.replace(/[.+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
      if (skillPattern.test(textLower)) {
        if (!skillSet.has(skill)) {
          foundSkills.push(skill);
          skillSet.add(skill);
        }
      }
    });

    // Extract from "Skills" section if exists
    const skillsMatch = text.match(/(?:skills?|technical skills?|core competencies|technologies)[:\s]+(.*?)(?=\n\n|\n(?:experience|education|projects)|$)/is);
    if (skillsMatch) {
      const skillsSection = skillsMatch[1];
      
      // Split by common delimiters
      const skillTokens = skillsSection.split(/[,;•\n|]+/).map(s => s.trim());
      
      skillTokens.forEach((token) => {
        const normalized = token.toLowerCase().trim();
        if (normalized.length > 1) {
          // Check against common skills
          this.commonSkills.forEach(skill => {
            if (normalized.includes(skill) || skill.includes(normalized)) {
              if (!skillSet.has(skill)) {
                foundSkills.push(skill);
                skillSet.add(skill);
              }
            }
          });
          
          // Also add the token itself if it looks like a skill
          if (this.looksLikeSkill(normalized) && !skillSet.has(normalized)) {
            foundSkills.push(normalized);
            skillSet.add(normalized);
          }
        }
      });
    }

    // Also scan entire document for technical terms
    const techTerms = this.extractTechnicalTerms(text);
    techTerms.forEach(term => {
      if (!skillSet.has(term)) {
        foundSkills.push(term);
        skillSet.add(term);
      }
    });

    return foundSkills;
  }

  private looksLikeSkill(token: string): boolean {
    // Filter out common words that aren't skills
    const commonWords = ['and', 'or', 'with', 'using', 'the', 'for', 'of', 'in', 'to', 'a', 'an'];
    if (commonWords.includes(token)) {
      return false;
    }
    
    // Must be alphanumeric with possible dots, hyphens, or spaces
    if (!/^[a-z0-9.\s-]+$/.test(token)) {
      return false;
    }
    
    // Should be reasonably short (skills are usually 1-4 words)
    const wordCount = token.split(/\s+/).length;
    if (wordCount > 4) {
      return false;
    }
    
    return true;
  }

  private extractTechnicalTerms(text: string): string[] {
    const terms: string[] = [];
    const textLower = text.toLowerCase();
    
    // Look for version numbers and frameworks (e.g., "React 18", "Python 3.9")
    const versionPattern = /\b([a-z]+(?:\.[a-z]+)?)\s+\d+(?:\.\d+)?\b/gi;
    let match;
    while ((match = versionPattern.exec(textLower)) !== null) {
      const term = match[1].toLowerCase();
      if (this.commonSkills.has(term)) {
        terms.push(term);
      }
    }
    
    // Look for framework/library mentions
    const frameworkPatterns = [
      /\busing\s+([a-z]+(?:\.[a-z]+)?)\b/gi,
      /\bwith\s+([a-z]+(?:\.[a-z]+)?)\b/gi,
      /\bexperience in\s+([a-z]+(?:\.[a-z]+)?)\b/gi,
      /\bproficient in\s+([a-z]+(?:\.[a-z]+)?)\b/gi,
    ];
    
    frameworkPatterns.forEach(pattern => {
      let m;
      while ((m = pattern.exec(textLower)) !== null) {
        const term = m[1].toLowerCase();
        if (this.commonSkills.has(term)) {
          terms.push(term);
        }
      }
    });
    
    return [...new Set(terms)];
  }

  private extractExperience(text: string): ExperienceItem[] {
    const experiences: ExperienceItem[] = [];
    
    // Look for experience section
    const expMatch = text.match(/(?:experience|work history|employment)[:\s]+(.*?)(?=\n\n[A-Z]|education|skills|$)/is);
    
    if (expMatch) {
      const expSection = expMatch[1];
      const lines = expSection.split('\n').filter(line => line.trim());
      
      let currentExp: Partial<ExperienceItem> = {};
      
      lines.forEach((line) => {
        const trimmed = line.trim();
        
        // Detect job title patterns
        if (trimmed.match(/^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s*(?:Engineer|Developer|Manager|Analyst|Specialist|Lead|Architect)/i)) {
          if (currentExp.title) {
            experiences.push(currentExp as ExperienceItem);
          }
          currentExp = { title: trimmed, company: '', duration: '', description: '' };
        }
        // Detect company name
        else if (trimmed.match(/^[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*(?:\s+Inc\.?|\s+LLC|\s+Ltd\.?|\s+Corp\.?)?/i) && !currentExp.company) {
          currentExp.company = trimmed;
        }
        // Detect duration
        else if (trimmed.match(/\d{4}\s*[-–]\s*(?:\d{4}|present|current)/i)) {
          currentExp.duration = trimmed;
          currentExp.yearsOfExperience = this.calculateYears(trimmed);
        }
        // Description
        else if (currentExp.title && trimmed) {
          currentExp.description = (currentExp.description || '') + ' ' + trimmed;
        }
      });
      
      if (currentExp.title) {
        experiences.push(currentExp as ExperienceItem);
      }
    }

    return experiences;
  }

  private extractEducation(text: string): EducationItem[] {
    const education: EducationItem[] = [];
    
    // More flexible education section matching
    const eduMatch = text.match(/(?:education|academic background|qualifications|academic qualifications)[:\s]+(.*?)(?=\n\n(?:experience|work|employment|skills|projects|certifications)|$)/is);
    
    if (eduMatch) {
      const eduSection = eduMatch[1];
      
      // Try to parse structured education entries
      const entries = this.parseEducationEntries(eduSection);
      if (entries.length > 0) {
        return entries;
      }
      
      // Fallback: line-by-line parsing
      const lines = eduSection.split('\n').filter(line => line.trim());
      
      let currentEdu: Partial<EducationItem> = {};
      
      lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) return;
        
        // Detect degree patterns (more comprehensive)
        const degreeMatch = trimmed.match(/\b(B\.?S\.?C?\.?|M\.?S\.?C?\.?|B\.?A\.?|M\.?A\.?|B\.?Tech\.?|M\.?Tech\.?|Ph\.?D\.?|Doctor(?:ate)?|Bachelor(?:'s)?|Master(?:'s)?|Associate|Diploma|B\.?E\.?|M\.?E\.?|B\.?Com\.?|M\.?Com\.?|B\.?B\.?A\.?|M\.?B\.?A\.?)\b/i);
        
        if (degreeMatch) {
          // Save previous education entry if exists
          if (currentEdu.degree) {
            education.push(this.normalizeEducation(currentEdu as EducationItem));
          }
          
          // Extract field of study from the same line
          let degree = trimmed;
          let field = '';
          
          // Pattern: "Bachelor of Science in Computer Science"
          const fieldMatch = trimmed.match(/(?:in|of)\s+([A-Z][a-zA-Z\s]+?)(?:\s*[-,]|\s*$|from)/i);
          if (fieldMatch) {
            field = fieldMatch[1].trim();
          }
          
          currentEdu = { degree, institution: '', year: '', field };
        }
        // Detect institution (university, college, etc.)
        else if (trimmed.match(/\b(?:University|College|Institute|School|Academy|Polytechnic)\b/i)) {
          if (!currentEdu.institution) {
            // Clean up the institution name
            let institution = trimmed.replace(/^[-•*]\s*/, '').trim();
            
            // If it has "from" or "at", extract the part after
            const fromMatch = institution.match(/(?:from|at)\s+(.+)/i);
            if (fromMatch) {
              institution = fromMatch[1].trim();
            }
            
            currentEdu.institution = institution;
          }
        }
        // Detect year/date range
        else if (trimmed.match(/\d{4}/)) {
          if (!currentEdu.year) {
            // Extract year range or single year
            const yearMatch = trimmed.match(/(\d{4})\s*[-–]?\s*(\d{4})?/);
            if (yearMatch) {
              currentEdu.year = yearMatch[2] ? `${yearMatch[1]} - ${yearMatch[2]}` : yearMatch[1];
            }
          }
        }
        // Check if current line contains both degree and institution in one line
        else if (currentEdu.degree && !currentEdu.institution && trimmed.length > 10) {
          // Might be the institution on the next line
          if (!trimmed.match(/^[-•*]/)) {
            currentEdu.institution = trimmed;
          }
        }
      });
      
      // Add the last education entry
      if (currentEdu.degree) {
        education.push(this.normalizeEducation(currentEdu as EducationItem));
      }
    }
    
    // Also try to find education entries scattered in the document
    if (education.length === 0) {
      const scatteredEducation = this.findScatteredEducation(text);
      if (scatteredEducation.length > 0) {
        return scatteredEducation;
      }
    }

    return education;
  }

  private parseEducationEntries(eduSection: string): EducationItem[] {
    const entries: EducationItem[] = [];
    
    // Pattern: Degree, Institution, Year on separate or same lines
    // Split by double newlines or common separators
    const blocks = eduSection.split(/\n\s*\n/).filter(b => b.trim());
    
    blocks.forEach(block => {
      const lines = block.split('\n').map(l => l.trim()).filter(l => l);
      if (lines.length === 0) return;
      
      let degree = '';
      let institution = '';
      let year = '';
      let field = '';
      
      lines.forEach(line => {
        // Check for degree
        if (line.match(/\b(B\.?S\.?|M\.?S\.?|B\.?A\.?|M\.?A\.?|B\.?Tech|M\.?Tech|Ph\.?D|Bachelor|Master|Doctorate)/i)) {
          degree = line;
          
          // Extract field if present
          const fieldMatch = line.match(/(?:in|of)\s+([A-Z][a-zA-Z\s]+?)(?:\s*[-,]|\s*$|from)/i);
          if (fieldMatch) {
            field = fieldMatch[1].trim();
          }
        }
        // Check for institution
        else if (line.match(/University|College|Institute|School/i)) {
          institution = line.replace(/^[-•*]\s*/, '').trim();
        }
        // Check for year
        else if (line.match(/\d{4}/)) {
          const yearMatch = line.match(/(\d{4})\s*[-–]?\s*(\d{4})?/);
          if (yearMatch) {
            year = yearMatch[2] ? `${yearMatch[1]} - ${yearMatch[2]}` : yearMatch[1];
          }
        }
      });
      
      if (degree) {
        entries.push({ degree, institution: institution || '', year: year || '', field });
      }
    });
    
    return entries;
  }

  private findScatteredEducation(text: string): EducationItem[] {
    const education: EducationItem[] = [];
    
    // Look for degree patterns throughout the document
    const degreePatterns = [
      /(?:Bachelor|B\.?S\.?|B\.?A\.?|B\.?Tech|B\.?E\.?)\s+(?:of|in)?\s*(?:Science|Arts|Technology|Engineering|Commerce|Business)?\s*(?:in)?\s*([A-Za-z\s]+?)(?:\s+from\s+|\s+at\s+|\s*[-,]\s*)([A-Z][a-zA-Z\s]+?(?:University|College|Institute))/gi,
      /(?:Master|M\.?S\.?|M\.?A\.?|M\.?Tech|M\.?E\.?)\s+(?:of|in)?\s*(?:Science|Arts|Technology|Engineering|Commerce|Business)?\s*(?:in)?\s*([A-Za-z\s]+?)(?:\s+from\s+|\s+at\s+|\s*[-,]\s*)([A-Z][a-zA-Z\s]+?(?:University|College|Institute))/gi,
      /(?:Ph\.?D\.?|Doctorate)\s+(?:in)?\s*([A-Za-z\s]+?)(?:\s+from\s+|\s+at\s+|\s*[-,]\s*)([A-Z][a-zA-Z\s]+?(?:University|College|Institute))/gi,
    ];
    
    degreePatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const fullMatch = match[0];
        const field = match[1]?.trim() || '';
        const institution = match[2]?.trim() || '';
        
        // Try to find year nearby
        const contextStart = Math.max(0, match.index - 100);
        const contextEnd = Math.min(text.length, match.index + fullMatch.length + 100);
        const context = text.substring(contextStart, contextEnd);
        
        const yearMatch = context.match(/\b(19|20)\d{2}\b/);
        const year = yearMatch ? yearMatch[0] : '';
        
        education.push({
          degree: fullMatch,
          institution,
          year,
          field,
        });
      }
    });
    
    return education;
  }

  private normalizeEducation(edu: EducationItem): EducationItem {
    return {
      degree: edu.degree?.trim() || '',
      institution: edu.institution?.trim() || '',
      year: edu.year?.trim() || '',
      field: edu.field?.trim(),
    };
  }

  private extractProjects(text: string): ProjectItem[] {
    const projects: ProjectItem[] = [];
    
    const projMatch = text.match(/projects?[:\s]+(.*?)(?=\n\n[A-Z]|experience|education|skills|$)/is);
    
    if (projMatch) {
      const projSection = projMatch[1];
      const projectBlocks = projSection.split(/\n(?=[A-Z])/);
      
      projectBlocks.forEach(block => {
        const lines = block.split('\n').filter(l => l.trim());
        if (lines.length > 0) {
          const title = lines[0].trim();
          const description = lines.slice(1).join(' ');
          const technologies = this.extractSkills(block);
          
          if (title) {
            projects.push({ title, description, technologies });
          }
        }
      });
    }

    return projects;
  }

  private extractContact(text: string): ContactInfo {
    const contact: ContactInfo = {};

    // Email
    const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) {
      contact.email = emailMatch[0];
    }

    // Phone
    const phoneMatch = text.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/);
    if (phoneMatch) {
      contact.phone = phoneMatch[0];
    }

    return contact;
  }

  private calculateYears(duration: string): number {
    const match = duration.match(/(\d{4})\s*[-–]\s*(?:(\d{4})|present|current)/i);
    if (match) {
      const startYear = parseInt(match[1]);
      const endYear = match[2] ? parseInt(match[2]) : new Date().getFullYear();
      return endYear - startYear;
    }
    return 0;
  }
}
