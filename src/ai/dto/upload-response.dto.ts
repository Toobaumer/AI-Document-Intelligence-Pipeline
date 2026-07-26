/**
 * Shape of the metadata block returned to the client.
 */
export class DocumentMetadataDto {
  fileName: string;
  pageCount: number;
  wordCount: number;
  fileSizeBytes: number;
  fileSizeReadable: string;
}

/**
 * Shape of Gemini's structured analysis of the document.
 */
export class AiAnalysisDto {
  summary: string;
  topics: string[];
  keyPoints: string[];
}

/**
 * Final response returned by POST /ai/upload
 */
export class UploadResponseDto {
  metadata: DocumentMetadataDto;
  markdown: string;
  summary: string;
  topics: string[];
  keyPoints: string[];
}
