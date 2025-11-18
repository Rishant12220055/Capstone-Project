import { Candidate, JobDescription } from './database.service';
import { OpenRouterService } from './openrouter.service';

export interface ResumeScore {
  overallScore: number;
  skillScore: number;
  experienceScore: number;
  educationScore: number;
  breakdown: ScoreBreakdown;
  aiInsights?: string; // AI-generated insights
}

export interface ScoreBreakdown {
  matchedSkills: string[];
  missingSkills: string[];
  experienceMatch: string;
  educationMatch: string;
}

export interface SkillGapAnalysis {
  matchScore: number;
  matchedSkills: string[];
  missingRequiredSkills: string[];
  missingPreferredSkills: string[];
  additionalSkills: string[];
  recommendations: string[];
}

export class ScoringService {
  private openRouterService: OpenRouterService;

  constructor(openRouterApiKey?: string) {
    this.openRouterService = new OpenRouterService(openRouterApiKey);
  }

  async calculateResumeScore(candidate: Candidate, jobDescription: JobDescription): Promise<ResumeScore> {
    const skillScore = this.calculateSkillScore(candidate, jobDescription);
    const experienceScore = this.calculateExperienceScore(candidate, jobDescription);
    const educationScore = this.calculateEducationScore(candidate, jobDescription);

    const overallScore = (skillScore.score * 0.5) + (experienceScore * 0.3) + (educationScore * 0.2);

    const baseScore: ResumeScore = {
      overallScore: Math.round(overallScore),
      skillScore: Math.round(skillScore.score),
      experienceScore: Math.round(experienceScore),
      educationScore: Math.round(educationScore),
      breakdown: {
        matchedSkills: skillScore.matched,
        missingSkills: skillScore.missing,
        experienceMatch: this.getExperienceMatchDescription(experienceScore),
        educationMatch: this.getEducationMatchDescription(educationScore),
      },
    };

    // Try to get AI insights
    try {
      const aiInsights = await this.getAIInsights(candidate, jobDescription, baseScore);
      if (aiInsights) {
        baseScore.aiInsights = aiInsights;
      }
    } catch (error) {
      console.log('AI insights unavailable, using standard scoring');
    }

    return baseScore;
  }

  private async getAIInsights(
    candidate: Candidate,
    jobDescription: JobDescription,
    scores: ResumeScore
  ): Promise<string | null> {
    try {
      const prompt = `You are an expert technical recruiter. Analyze this candidate for the position.

Position: ${jobDescription.title}
Job Description: ${jobDescription.description}

Candidate: ${candidate.name}
Skills: ${candidate.skills?.join(', ') || 'Not specified'}
Experience: ${candidate.experience?.map((e: any) => `${e.title} at ${e.company}`).join(', ') || 'Not specified'}
Education: ${candidate.education?.map((e: any) => e.degree).join(', ') || 'Not specified'}

Current Scores:
- Overall: ${scores.overallScore}/100
- Skills Match: ${scores.skillScore}/100
- Experience: ${scores.experienceScore}/100
- Education: ${scores.educationScore}/100

Matched Skills: ${scores.breakdown.matchedSkills.join(', ') || 'None'}
Missing Skills: ${scores.breakdown.missingSkills.join(', ') || 'None'}

Provide a brief 2-3 sentence professional analysis:
1. Key strengths for this role
2. Main concerns or gaps
3. Overall recommendation (Strong Match/Good Fit/Needs Development/Not Suitable)

Keep it concise and actionable.`;

      const response = await this.openRouterService.generateCompletion(prompt, 150);
      return response;
    } catch (error) {
      console.error('AI insights generation failed:', error);
      return null;
    }
  }

  private calculateSkillScore(candidate: Candidate, jobDescription: JobDescription): {
    score: number;
    matched: string[];
    missing: string[];
  } {
    const candidateSkills = (candidate.skills || []).map(s => this.normalizeSkill(s));
    const requiredSkills = (jobDescription.requiredSkills || []);
    const preferredSkills = (jobDescription.preferredSkills || []);

    const matchedRequired: string[] = [];
    const matchedRequiredNormalized = new Set<string>();

    requiredSkills.forEach(skill => {
      const normalizedSkill = this.normalizeSkill(skill);
      if (this.isSkillMatch(normalizedSkill, candidateSkills)) {
        matchedRequired.push(skill);
        matchedRequiredNormalized.add(normalizedSkill);
      }
    });

    const matchedPreferred: string[] = [];
    preferredSkills.forEach(skill => {
      const normalizedSkill = this.normalizeSkill(skill);
      if (this.isSkillMatch(normalizedSkill, candidateSkills)) {
        matchedPreferred.push(skill);
      }
    });

    const missingRequired = requiredSkills.filter(skill => 
      !matchedRequiredNormalized.has(this.normalizeSkill(skill))
    );

    // Score calculation: Required skills are worth 80%, Preferred skills 20%
    const requiredScore = (matchedRequired.length / Math.max(requiredSkills.length, 1)) * 80;
    const preferredScore = preferredSkills.length > 0 
      ? (matchedPreferred.length / preferredSkills.length) * 20 
      : 20;

    return {
      score: requiredScore + preferredScore,
      matched: [...matchedRequired, ...matchedPreferred],
      missing: missingRequired,
    };
  }

  private normalizeSkill(skill: string): string {
    return skill.toLowerCase()
      .replace(/\./g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private isSkillMatch(normalizedJobSkill: string, candidateSkills: string[]): boolean {
    // Check for exact match
    if (candidateSkills.includes(normalizedJobSkill)) {
      return true;
    }

    // Check for partial matches and synonyms
    const skillVariations = this.getSkillVariations(normalizedJobSkill);
    
    for (const variation of skillVariations) {
      for (const candidateSkill of candidateSkills) {
        // Exact match
        if (candidateSkill === variation) {
          return true;
        }
        // Contains match (for compound skills)
        if (candidateSkill.includes(variation) || variation.includes(candidateSkill)) {
          // Ensure it's a real match, not just substring (e.g., 'java' shouldn't match 'javascript')
          const words1 = candidateSkill.split(/[\s,/-]+/);
          const words2 = variation.split(/[\s,/-]+/);
          
          for (const w1 of words1) {
            for (const w2 of words2) {
              if (w1 === w2 && w1.length > 2) {
                return true;
              }
            }
          }
        }
      }
    }

    return false;
  }

  private getSkillVariations(skill: string): string[] {
    const variations = [skill];
    
    // Common skill synonyms and variations
    const synonymMap: Record<string, string[]> = {
      'javascript': ['js', 'ecmascript', 'es6', 'es2015'],
      'typescript': ['ts'],
      'nodejs': ['node.js', 'node', 'expressjs', 'express'],
      'reactjs': ['react', 'react.js'],
      'vuejs': ['vue', 'vue.js'],
      'angular': ['angularjs', 'angular.js'],
      'postgresql': ['postgres', 'psql'],
      'mongodb': ['mongo'],
      'kubernetes': ['k8s'],
      'docker': ['containerization'],
      'aws': ['amazon web services'],
      'gcp': ['google cloud platform', 'google cloud'],
      'azure': ['microsoft azure'],
      'rest': ['rest api', 'restful', 'restful api'],
      'graphql': ['graph ql'],
      'ci/cd': ['continuous integration', 'continuous deployment', 'cicd'],
      'html': ['html5'],
      'css': ['css3'],
      'sql': ['structured query language'],
      'nosql': ['no-sql'],
      'api': ['apis', 'application programming interface'],
      'git': ['github', 'gitlab', 'version control'],
      'agile': ['scrum', 'agile methodology'],
      'machine learning': ['ml', 'machinelearning'],
      'deep learning': ['dl', 'deeplearning'],
      'artificial intelligence': ['ai'],
      'natural language processing': ['nlp'],
    };

    // Add variations from synonym map
    for (const [key, syns] of Object.entries(synonymMap)) {
      if (skill === key || syns.includes(skill)) {
        variations.push(key, ...syns);
      }
    }

    return [...new Set(variations)];
  }

  private calculateExperienceScore(candidate: Candidate, jobDescription: JobDescription): number {
    const candidateExp = candidate.experience || [];
    
    // Calculate total years of experience
    const totalYears = candidateExp.reduce((sum, exp: any) => {
      return sum + (exp.yearsOfExperience || 0);
    }, 0);

    // Parse required experience from job description
    const requiredYears = this.parseRequiredExperience(jobDescription.experienceLevel || '');

    if (totalYears >= requiredYears) {
      return 100;
    } else if (totalYears >= requiredYears * 0.75) {
      return 80;
    } else if (totalYears >= requiredYears * 0.5) {
      return 60;
    } else if (totalYears > 0) {
      return 40;
    }
    
    return 20;
  }

  private calculateEducationScore(candidate: Candidate, jobDescription: JobDescription): number {
    const candidateEdu = candidate.education || [];
    
    if (candidateEdu.length === 0) {
      return 50; // Neutral if no education data
    }

    // Job description doesn't have education field in new schema, default to requiring bachelor's
    const jdEducation = (jobDescription.description || '').toLowerCase();
    
    // Check for degree match
    const hasBachelors = candidateEdu.some((edu: any) => 
      edu.degree?.toLowerCase().includes('bachelor') || edu.degree?.toLowerCase().includes('b.s') || edu.degree?.toLowerCase().includes('b.a')
    );
    
    const hasMasters = candidateEdu.some((edu: any) => 
      edu.degree?.toLowerCase().includes('master') || edu.degree?.toLowerCase().includes('m.s') || edu.degree?.toLowerCase().includes('m.a')
    );
    
    const hasPhd = candidateEdu.some((edu: any) => 
      edu.degree?.toLowerCase().includes('phd') || edu.degree?.toLowerCase().includes('doctorate')
    );

    if (jdEducation.includes('phd') || jdEducation.includes('doctorate')) {
      return hasPhd ? 100 : hasMasters ? 70 : hasBachelors ? 50 : 30;
    } else if (jdEducation.includes('master')) {
      return hasMasters || hasPhd ? 100 : hasBachelors ? 80 : 40;
    } else if (jdEducation.includes('bachelor')) {
      return hasBachelors || hasMasters || hasPhd ? 100 : 60;
    }

    return 70; // Default score if no specific requirement
  }

  private parseRequiredExperience(expRequired: string): number {
    const match = expRequired.match(/(\d+)\s*(?:\+)?\s*years?/i);
    return match ? parseInt(match[1]) : 2; // Default to 2 years if not specified
  }

  private getExperienceMatchDescription(score: number): string {
    if (score >= 90) return 'Exceeds requirements';
    if (score >= 70) return 'Meets requirements';
    if (score >= 50) return 'Partially meets requirements';
    return 'Below requirements';
  }

  private getEducationMatchDescription(score: number): string {
    if (score >= 90) return 'Matches or exceeds requirements';
    if (score >= 70) return 'Meets requirements';
    if (score >= 50) return 'Acceptable';
    return 'Below preferred level';
  }

  analyzeSkillGap(candidate: Candidate, jobDescription: JobDescription): SkillGapAnalysis {
    const candidateSkills = (candidate.skills || []).map(s => s.toLowerCase());
    const requiredSkills = (jobDescription.requiredSkills || []).map(s => s.toLowerCase());
    const preferredSkills = (jobDescription.preferredSkills || []).map(s => s.toLowerCase());

    const matchedRequired = requiredSkills.filter(skill => 
      candidateSkills.some(cs => cs.includes(skill) || skill.includes(cs))
    );

    const matchedPreferred = preferredSkills.filter(skill => 
      candidateSkills.some(cs => cs.includes(skill) || skill.includes(cs))
    );

    const missingRequired = requiredSkills.filter(skill => !matchedRequired.includes(skill));
    const missingPreferred = preferredSkills.filter(skill => !matchedPreferred.includes(skill));

    const additionalSkills = candidateSkills.filter(skill => 
      !requiredSkills.some(rs => skill.includes(rs) || rs.includes(skill)) &&
      !preferredSkills.some(ps => skill.includes(ps) || ps.includes(skill))
    );

    const matchScore = (matchedRequired.length / Math.max(requiredSkills.length, 1)) * 100;

    const recommendations = this.generateRecommendations(missingRequired, missingPreferred);

    return {
      matchScore: Math.round(matchScore),
      matchedSkills: [...matchedRequired, ...matchedPreferred],
      missingRequiredSkills: missingRequired,
      missingPreferredSkills: missingPreferred,
      additionalSkills,
      recommendations,
    };
  }

  private generateRecommendations(missingRequired: string[], missingPreferred: string[]): string[] {
    const recommendations: string[] = [];

    if (missingRequired.length > 0) {
      recommendations.push(`Priority skills to develop: ${missingRequired.slice(0, 3).join(', ')}`);
    }

    if (missingPreferred.length > 0) {
      recommendations.push(`Beneficial skills to acquire: ${missingPreferred.slice(0, 3).join(', ')}`);
    }

    if (missingRequired.length === 0) {
      recommendations.push('Candidate meets all required skill criteria');
    }

    return recommendations;
  }

  generateHiringRecommendation(candidate: Candidate): {
    recommendation: 'hire' | 'interview' | 'maybe' | 'reject';
    reason: string;
    confidence: number;
  } {
    const overallScore = candidate.overallScore || 0;
    const resumeScore = candidate.resumeScore || 0;
    const technicalScore = candidate.technicalScore || 0;
    const behavioralScore = candidate.behavioralScore || 0;

    // Calculate confidence based on available data
    const dataPoints = [resumeScore, technicalScore, behavioralScore].filter(s => s > 0).length;
    const confidence = (dataPoints / 3) * 100;

    if (overallScore >= 80 && resumeScore >= 70) {
      return {
        recommendation: 'hire',
        reason: 'Excellent match with strong qualifications and performance',
        confidence,
      };
    } else if (overallScore >= 65 && resumeScore >= 60) {
      return {
        recommendation: 'interview',
        reason: 'Good potential candidate, recommend further interview rounds',
        confidence,
      };
    } else if (overallScore >= 50) {
      return {
        recommendation: 'maybe',
        reason: 'Mixed qualifications, consider for alternative roles',
        confidence,
      };
    } else {
      return {
        recommendation: 'reject',
        reason: 'Does not meet minimum requirements for the position',
        confidence,
      };
    }
  }
}
