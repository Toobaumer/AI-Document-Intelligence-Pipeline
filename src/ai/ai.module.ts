import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { GeminiService } from './gemini/gemini.service';

@Module({
  imports: [
    // Store uploads in memory (file.buffer) rather than on disk —
    // this project intentionally avoids any persistence layer.
    MulterModule.register({
      storage: memoryStorage(),
    }),
  ],
  controllers: [AiController],
  providers: [AiService, GeminiService],
})
export class AiModule {}
