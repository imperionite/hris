import { env } from '../src/config/env.js';

const moodleUrl = env.MOODLE_URL.replace(/\/+$/, '');

const username = process.env.MOODLE_TEST_USERNAME;
const password = process.env.MOODLE_TEST_PASSWORD;

if (!username || !password) {
  throw new Error('Moodle test credentials are missing.');
}

async function testMoodleAuthentication() {
  const body = new URLSearchParams({
    username: username!,
    password: password!,
    service: 'moodle_mobile_app',
  });

  console.log('Testing Moodle authentication using Node.js fetch...');

  try {
    const response = await fetch(`${moodleUrl}/login/token.php`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body,
      signal: AbortSignal.timeout(15000),
    });

    console.log('HTTP Status:', response.status);
    console.log('Response Headers:');

    console.log({
      server: response.headers.get('server'),
      contentType: response.headers.get('content-type'),
    });

    const result = await response.json();

    console.log('Token received:', Boolean(result.token));
    console.log('Moodle error:', result.error ?? null);
    console.log('Moodle error code:', result.errorcode ?? null);
  } catch (error) {
    console.error('Node.js request failed:', error);
  }
}

await testMoodleAuthentication();
