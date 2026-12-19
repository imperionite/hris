import https from 'node:https';

import { env } from '../src/config/env.js';

const username = process.env.MOODLE_TEST_USERNAME;
const password = process.env.MOODLE_TEST_PASSWORD;

if (!username || !password) {
  throw new Error('Moodle test credentials are missing.');
}

const body = new URLSearchParams({
  username,
  password,
  service: 'moodle_mobile_app',
}).toString();

const url = new URL('/login/token.php', env.MOODLE_URL);

const request = https.request(
  url,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': Buffer.byteLength(body),
      Accept: 'application/json',
      'User-Agent': 'Imperionite-HRIS/1.0',
    },
    timeout: 15000,
  },
  (response) => {
    console.log('HTTP Status:', response.statusCode);

    console.log('Response Headers:', {
      server: response.headers.server,
      contentType: response.headers['content-type'],
    });

    let responseBody = '';

    response.setEncoding('utf8');

    response.on('data', (chunk: string) => {
      responseBody += chunk;
    });

    response.on('end', () => {
      if (response.headers['content-type']?.includes('application/json')) {
        try {
          const result = JSON.parse(responseBody);

          console.log('Token received:', Boolean(result.token));
          console.log('Moodle error:', result.error ?? null);
        } catch {
          console.log('Invalid JSON response.');
        }
      } else {
        console.log('Response body:', responseBody.slice(0, 500));
      }
    });
  },
);

request.on('error', (error) => {
  console.error('HTTPS request failed:', error.message);
});

request.on('timeout', () => {
  request.destroy(new Error('Request timed out'));
});

request.end(body);
