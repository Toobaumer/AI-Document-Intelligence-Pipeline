import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import configuration from './config/configuration';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    // Loads .env into process.env and exposes typed config via ConfigService
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),

    // Serves the vanilla HTML/CSS/JS frontend directly from NestJS,
    // so the browser is the only tool needed to use the app.
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
    }),

    AiModule,
  ],
})
export class AppModule {}
