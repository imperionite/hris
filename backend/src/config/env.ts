import dotenv from 'dotenv';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  PORT: z.coerce.number().int().positive().default(3000),

  // CORS: Convert comma-separated URLs into an array.
  FRONTEND_URL: z
    .string()
    .min(1)
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().url()).min(1)),

  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().min(1),

  // CA certificate path
  CA_PATH: z.string().min(1).default('ssl/ca.pem'),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('1h'),
  MOODLE_URL: z.string().url(),
  MOODLE_SERVICE: z.string().min(1).default('moodle_mobile_app'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);

  process.exit(1);
}

const caPath = path.resolve(process.cwd(), parsed.data.CA_PATH);

if (!fs.existsSync(caPath)) {
  console.error(`CA certificate not found: ${caPath}`);
  process.exit(1);
}

if (!fs.statSync(caPath).isFile()) {
  console.error(`CA_PATH must point to a file: ${caPath}`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  CA_PATH: caPath,
};
