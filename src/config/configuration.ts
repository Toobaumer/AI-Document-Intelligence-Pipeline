/**
 * Centralized, typed configuration.
 *
 * NestJS's ConfigModule loads process.env, and this factory function
 * shapes those raw string values into a strongly-typed object that the
 * rest of the app can safely inject via ConfigService.get<T>('key').
 */
export interface AppConfig {
  port: number;
  gemini: {
    apiKey: string;
    model: string;
  };
  upload: {
    maxFileSizeBytes: number;
  };
}

export default (): AppConfig => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  gemini: {
    apiKey: process.env.GEMINI_API_KEY ?? '',
    model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
  },
  upload: {
    maxFileSizeBytes: parseInt(
      process.env.MAX_FILE_SIZE_BYTES ?? `${10 * 1024 * 1024}`,
      10,
    ),
  },
});
