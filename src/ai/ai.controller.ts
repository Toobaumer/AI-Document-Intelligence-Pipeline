import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { AiService } from './ai.service';
import { UploadResponseDto } from './dto/upload-response.dto';

@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly configService: ConfigService,
  ) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadPdf(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<UploadResponseDto> {
    // --- Manual validation instead of a class-validator DTO ---
    // The uploaded file arrives via multipart/form-data as a Buffer that
    // Multer attaches to the request; it isn't a plain object that
    // class-validator/class-transformer can inspect, so we validate it
    // explicitly here and throw the same kind of HTTP exceptions a DTO
    // pipe would.

    if (!file) {
      throw new BadRequestException(
        'No file was uploaded. Please attach a PDF using the "file" field.',
      );
    }

    if (file.size === 0) {
      throw new BadRequestException('The uploaded file is empty.');
    }

    const maxSize =
      this.configService.get<number>('upload.maxFileSizeBytes') ??
      10 * 1024 * 1024;

    if (file.size > maxSize) {
      throw new BadRequestException(
        `The uploaded file is too large. Maximum allowed size is ${(
          maxSize /
          (1024 * 1024)
        ).toFixed(0)}MB.`,
      );
    }

    const isPdfMimeType = file.mimetype === 'application/pdf';
    const isPdfExtension = file.originalname?.toLowerCase().endsWith('.pdf');

    if (!isPdfMimeType || !isPdfExtension) {
      throw new BadRequestException(
        'Unsupported file type. Only PDF files are accepted.',
      );
    }

    return this.aiService.processPdf(file);
  }
}
