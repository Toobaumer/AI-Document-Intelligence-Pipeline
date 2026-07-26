import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

export interface GeminiAnalysis {
  summary: string;
  topics: string[];
  keyPoints: string[];
}

/**
 * Thin, isolated wrapper around the Gemini API.
 *
 * Keeping all Gemini-specific code (prompt, client setup, response parsing)
 * in one service means the rest of the app never needs to know which LLM
 * provider is behind AiService — swapping models/providers later only
 * touches this file.
 */
@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly client: GoogleGenAI;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('gemini.apiKey');
    this.model =
      this.configService.get<string>('gemini.model') ?? 'gemini-2.5-flash';

    if (!apiKey) {
      this.logger.warn(
        'GEMINI_API_KEY is not set. Requests to Gemini will fail until it is configured in .env',
      );
    }

    this.client = new GoogleGenAI({ apiKey: apiKey ?? '' });
  }

  /**
   * Sends cleaned markdown to Gemini 2.5 Flash and asks for a summary,
   * topics, and key points, returned as strict JSON.
   */
  async analyzeDocument(markdown: string): Promise<GeminiAnalysis> {
    const prompt = this.buildPrompt(markdown);

    try {
      const response = await this.client.models.generateContent({
        model: this.model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const rawText = response.text;

      if (!rawText) {
        throw new Error('Gemini returned an empty response.');
      }

      return this.parseAnalysis(rawText);
    } catch (error) {
      this.logger.error(`Gemini request failed: ${error.message}`, error.stack);
      throw new InternalServerErrorException(
        'The AI analysis step failed. Please verify your GEMINI_API_KEY and try again.',
      );
    }
  }

  private buildPrompt(markdown: string): string {
    // Truncate extremely long documents so we stay comfortably within
    // context limits; Gemini 2.5 Flash has a large window, but portfolio
    // demos should stay fast and predictable.
    const MAX_CHARS = 60_000;
    const truncated =
      markdown.length > MAX_CHARS
        ? `${markdown.slice(0, MAX_CHARS)}\n\n[...document truncated for analysis...]`
        : markdown;

    return `You are a document analysis assistant. Read the following Markdown document extracted from a PDF and respond with ONLY a valid JSON object (no markdown fences, no commentary) matching exactly this shape:

{
  "summary": "a concise 3-5 sentence summary of the document",
  "topics": ["short topic 1", "short topic 2", "..."],
  "keyPoints": ["key point 1", "key point 2", "key point 3", "key point 4", "key point 5"]
}

Rules:
- "topics" should be 3 to 8 short topic labels (1-4 words each).
- "keyPoints" should be exactly 5 concise, standalone key points.
- Do not include any text before or after the JSON object.

Document:
"""
${truncated}
"""`;
  }

  private parseAnalysis(rawText: string): GeminiAnalysis {
    // Gemini is asked for pure JSON, but we defensively strip markdown
    // code fences in case the model wraps the JSON in ```json ... ```.
    const cleaned = rawText
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    let parsed: any;
    try {
      parsed = JSON.parse(cleaned);
    } catch (error) {
      this.logger.error(`Failed to parse Gemini JSON response: ${cleaned}`);
      throw new Error('Gemini response was not valid JSON.');
    }

    return {
      summary: typeof parsed.summary === 'string' ? parsed.summary : '',
      topics: Array.isArray(parsed.topics) ? parsed.topics : [],
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
    };
  }
}
