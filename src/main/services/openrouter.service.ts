import axios from 'axios';

export interface AIGeneratedQuestion {
  question: string;
  type: 'technical' | 'behavioral' | 'situational';
  expectedKeywords: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
}

export class OpenRouterService {
  private apiKey: string;
  private baseURL = 'https://openrouter.ai/api/v1';

  constructor(apiKey?: string) {
    // Use environment variable or passed key
    this.apiKey = apiKey || process.env.OPENROUTER_API_KEY || '';
  }

  async generateInterviewQuestions(
    jobTitle: string,
    jobDescription: string,
    requiredSkills: string[],
    candidateName?: string
  ): Promise<AIGeneratedQuestion[]> {
    if (!this.apiKey) {
      console.warn('OpenRouter API key not configured. Using fallback questions.');
      return [];
    }

    try {
      const prompt = `You are an expert technical recruiter. Generate 9 diverse interview questions for the position of "${jobTitle}".

Job Description: ${jobDescription}

Required Skills: ${requiredSkills.join(', ')}
${candidateName ? `Candidate Name: ${candidateName}` : ''}

Generate exactly 9 questions in the following format as a JSON array:
- 5 technical questions covering the required skills (vary difficulty: 2 easy, 2 medium, 1 hard)
- 3 behavioral questions (medium difficulty)
- 1 situational question related to the role (hard difficulty)

Each question should be a JSON object with:
{
  "question": "the actual question text",
  "type": "technical" | "behavioral" | "situational",
  "expectedKeywords": ["array", "of", "keywords"],
  "difficulty": "easy" | "medium" | "hard",
  "category": "specific skill or competency"
}

IMPORTANT: Return ONLY the JSON array, no explanations or markdown formatting.`;

      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: 'meta-llama/llama-3.1-8b-instruct:free', // Free model
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.8, // Higher temperature for more variety
          max_tokens: 2000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://github.com/yourusername/quick-screening',
            'X-Title': 'Quick Screening AI Recruiter'
          },
          timeout: 30000 // 30 second timeout
        }
      );

      const content = response.data.choices[0].message.content.trim();
      
      // Parse JSON response
      let questions: AIGeneratedQuestion[];
      try {
        // Remove markdown code blocks if present
        const jsonText = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        questions = JSON.parse(jsonText);
      } catch (parseError) {
        console.error('Failed to parse AI response:', content);
        return [];
      }

      console.log(`Generated ${questions.length} AI questions for ${jobTitle}`);
      return questions;

    } catch (error: any) {
      console.error('OpenRouter API error:', error.response?.data || error.message);
      return [];
    }
  }

  // Generate a simple text completion (for resume insights, etc.)
  async generateCompletion(prompt: string, maxTokens: number = 200): Promise<string | null> {
    if (!this.apiKey) {
      return null;
    }

    try {
      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: 'meta-llama/llama-3.1-8b-instruct:free',
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7,
          max_tokens: maxTokens
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://github.com/yourusername/quick-screening',
            'X-Title': 'Quick Screening AI Recruiter'
          },
          timeout: 20000
        }
      );

      return response.data.choices[0].message.content.trim();

    } catch (error: any) {
      console.error('OpenRouter completion error:', error.response?.data || error.message);
      return null;
    }
  }

  // Test the API connection
  async testConnection(): Promise<boolean> {
    if (!this.apiKey) {
      return false;
    }

    try {
      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: 'meta-llama/llama-3.1-8b-instruct:free',
          messages: [{ role: 'user', content: 'Say "connected"' }],
          max_tokens: 10
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      return response.status === 200;
    } catch (error) {
      console.error('OpenRouter connection test failed:', error);
      return false;
    }
  }
}
