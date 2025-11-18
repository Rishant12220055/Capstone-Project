import { InterviewQuestion } from './interview.service';

export interface TranscriptionResult {
  transcript: string;
  confidence: number;
  keywords: string[];
  duration: number;
  technicalScore: number;
}

export class SpeechToTextService {
  // Analyze transcript against expected keywords
  analyzeTranscript(
    transcript: string,
    question: InterviewQuestion,
    duration: number
  ): TranscriptionResult {
    const words = this.tokenize(transcript);
    const keywords = this.extractKeywords(words, question.expectedKeywords);
    const confidence = this.calculateConfidence(transcript, duration);
    const technicalScore = this.calculateTechnicalScore(keywords, question.expectedKeywords, transcript);

    return {
      transcript,
      confidence,
      keywords,
      duration,
      technicalScore,
    };
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2);
  }

  private extractKeywords(words: string[], expectedKeywords: string[]): string[] {
    const found: string[] = [];
    
    expectedKeywords.forEach(keyword => {
      const keywordLower = keyword.toLowerCase();
      const keywordWords = keywordLower.split(' ');
      
      // Check for multi-word keywords
      if (keywordWords.length > 1) {
        const text = words.join(' ');
        if (text.includes(keywordLower)) {
          found.push(keyword);
        }
      } else {
        // Single word keyword
        if (words.includes(keywordLower)) {
          found.push(keyword);
        }
      }
    });

    return found;
  }

  private calculateConfidence(transcript: string, duration: number): number {
    // Base confidence on transcript quality
    const wordCount = transcript.split(' ').length;
    const avgWordsPerMinute = (wordCount / duration) * 60;
    
    // Ideal speaking rate is 120-150 words per minute
    let confidence = 0.5;
    
    if (avgWordsPerMinute >= 100 && avgWordsPerMinute <= 180) {
      confidence = 0.8;
    } else if (avgWordsPerMinute >= 80 && avgWordsPerMinute <= 200) {
      confidence = 0.6;
    }

    // Penalize very short or very long responses
    if (wordCount < 20) {
      confidence *= 0.7;
    } else if (wordCount > 500) {
      confidence *= 0.8;
    }

    // Bonus for complete sentences
    const sentences = transcript.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length >= 3) {
      confidence += 0.1;
    }

    return Math.min(confidence, 1);
  }

  private calculateTechnicalScore(
    foundKeywords: string[],
    expectedKeywords: string[],
    transcript: string
  ): number {
    if (expectedKeywords.length === 0) return 0.5;

    // Keyword coverage (50%)
    const keywordCoverage = foundKeywords.length / expectedKeywords.length;

    // Response depth (30%) - based on length and detail
    const wordCount = transcript.split(' ').length;
    const depthScore = Math.min(wordCount / 150, 1);

    // Structure quality (20%) - presence of examples, explanations
    const hasExamples = /for example|such as|like|instance/i.test(transcript);
    const hasExplanation = /because|therefore|since|as a result/i.test(transcript);
    const structureScore = (hasExamples ? 0.5 : 0) + (hasExplanation ? 0.5 : 0);

    const totalScore = (keywordCoverage * 0.5) + (depthScore * 0.3) + (structureScore * 0.2);
    return Math.round(totalScore * 100) / 100;
  }

  // Process audio blob and return transcript (simulation)
  // In a real implementation, this would use Web Speech API or a service like Whisper
  async processAudio(_audioBlob: Blob): Promise<string> {
    // This is a placeholder - in production, you would:
    // 1. Use Web Speech API (browser-based)
    // 2. Use OpenAI Whisper (local model)
    // 3. Use cloud services like Google Speech-to-Text
    
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve('[Simulated transcript - In production, this would use Web Speech API or Whisper]');
      }, 1000);
    });
  }
}
