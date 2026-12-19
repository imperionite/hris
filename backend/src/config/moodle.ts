import { env } from './env.js';

export const moodleConfig = {
  baseUrl: env.MOODLE_URL.replace(/\/+$/, ''),
  service: env.MOODLE_SERVICE,
  timeout: 15_000,
} as const;
