import { Injectable, Logger } from '@nestjs/common';
import { parsePdfBuffer } from './utils/pdf-parser.util';
import { cleanExtractedText } from './utils/text-cleaner.util';
import { convertTextToMarkdown } from './utils/markdown-converter.util';
import { extractMetadata } from './utils/metadata-extractor.util';
import { GeminiService } from './gemini/gemini.service';
import { UploadResponseDto } from './dto/upload-response.dto';

/**
 * Orchestrates the full ingestion pipeline:
 *
 *   PDF buffer -> parse -> clean -> markdown -> metadata -> Gemini analysis
 *
 * This service intentionally contains no PDF-parsing or Gemini-specific
 * logic itself — it just wires together the single-responsibility helpers
 * in ./utils and ./gemini, which makes each step independently testable.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly geminiService: GeminiService) {}

  async processPdf(file: Express.Multer.File): Promise<UploadResponseDto> {
    this.logger.log(`Processing upload: ${file.originalname} (${file.size} bytes)`);

    // Step 1 & 2: Parse the PDF buffer and extract raw text + page count
    const parsed = await parsePdfBuffer(file.buffer);

    // Step 3: Clean the raw extracted text (whitespace, artifacts, etc.)
    const cleanedText = cleanExtractedText(parsed.rawText);

    // Step 4: Convert the cleaned text into readable Markdown
    const markdown = convertTextToMarkdown(cleanedText);

    // Step 5: Extract document metadata for the UI "cards"
    const metadata = extractMetadata(
      file.originalname,
      file.size,
      parsed.numPages,
      cleanedText,
    );

    // Step 6: Send the cleaned markdown to Gemini 2.5 Flash for analysis
    const analysis = await this.geminiService.analyzeDocument(markdown);

    return {
      metadata,
      markdown,
      summary: analysis.summary,
      topics: analysis.topics,
      keyPoints: analysis.keyPoints,
    };
  }
}
