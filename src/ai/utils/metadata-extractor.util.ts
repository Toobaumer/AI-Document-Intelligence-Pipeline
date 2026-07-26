import { DocumentMetadataDto } from '../dto/upload-response.dto';

/**
 * Builds the document metadata block shown as "cards" in the frontend.
 */
export function extractMetadata(
  fileName: string,
  fileSizeBytes: number,
  numPages: number,
  cleanedText: string,
): DocumentMetadataDto {
  const wordCount = countWords(cleanedText);

  return {
    fileName,
    pageCount: numPages,
    wordCount,
    fileSizeBytes,
    fileSizeReadable: formatFileSize(fileSizeBytes),
  };
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value.toFixed(2)} ${units[unitIndex]}`;
}
