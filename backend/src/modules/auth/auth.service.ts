import { moodleConfig } from '../../config/moodle.js';

export interface MoodleUser {
  id: number;
  username: string;
  firstname: string;
  lastname: string;
  email: string;
  token: string;
  department?: string;
  address?: string;
  phone?: string;
  mobile?: string;
  profilePicture?: string;
  city?: string;
  country?: string;
}

interface MoodleTokenResponse {
  token?: string;
  privatetoken?: string;
  error?: string;
  errorcode?: string;
  message?: string;
}

interface MoodleSiteInfoResponse {
  userid?: number;
  username?: string;
  fullname?: string;
  useremail?: string;
  exception?: string;
  errorcode?: string;
  message?: string;
}

interface MoodleUserProfileResponse {
  id: number;
  username: string;
  firstname: string;
  lastname: string;
  email: string;

  department?: string;
  address?: string;
  phone1?: string;
  phone2?: string;
  city?: string;
  country?: string;
  profileimageurl?: string;
  profileimageurlsmall?: string;
}

export class MoodleAuthenticationError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'MoodleAuthenticationError';
  }
}

const DEFAULT_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
const DEFAULT_ACCEPT = 'application/json, text/plain, */*';

function buildMoodleUrl(path: string): string {
  return new URL(path, moodleConfig.baseUrl).toString();
}

function getRequestHeaders(): Record<string, string> {
  const configuredUserAgent =
    'userAgent' in moodleConfig &&
    typeof moodleConfig.userAgent === 'string' &&
    moodleConfig.userAgent.trim()
      ? moodleConfig.userAgent.trim()
      : DEFAULT_USER_AGENT;

  const configuredAccept =
    'accept' in moodleConfig &&
    typeof moodleConfig.accept === 'string' &&
    moodleConfig.accept.trim()
      ? moodleConfig.accept.trim()
      : DEFAULT_ACCEPT;

  return {
    'Content-Type': 'application/x-www-form-urlencoded',
    'User-Agent': configuredUserAgent,
    Accept: configuredAccept,
  };
}

async function postMoodleForm<T>(url: string, params: URLSearchParams): Promise<T> {
  let response: Response;

  try {
    response = await fetch(url, {
      method: 'POST',
      headers: getRequestHeaders(),
      body: params,
      signal: AbortSignal.timeout(moodleConfig.timeout),
    });
  } catch (err) {
    console.error('[MoodleService] Network/timeout error:', {
      url,
      error: err instanceof Error ? err.message : String(err),
    });
    throw new MoodleAuthenticationError('Moodle service is currently unavailable', 502);
  }

  const rawText = await response.text();

  if (!response.ok) {
    console.error('[MoodleService] Non-OK HTTP response:', {
      url,
      status: response.status,
      server: response.headers.get('server'),
      bodySnippet: rawText.slice(0, 300),
    });

    const mappedStatus = response.status === 401 || response.status === 403 ? response.status : 502;
    throw new MoodleAuthenticationError('Unable to communicate with Moodle', mappedStatus);
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    console.error('[MoodleService] Non-JSON response body:', {
      url,
      bodySnippet: rawText.slice(0, 300),
    });
    throw new MoodleAuthenticationError('Invalid response received from Moodle', 502);
  }
}

async function getMoodleUserProfile(
  wsToken: string,
  userId: number,
): Promise<MoodleUserProfileResponse> {
  const params = new URLSearchParams({
    wstoken: wsToken,
    wsfunction: 'core_user_get_users_by_field',
    moodlewsrestformat: 'json',
    field: 'id',
    'values[0]': String(userId),
  });

  const result = await postMoodleForm<MoodleUserProfileResponse[]>(
    buildMoodleUrl('/webservice/rest/server.php'),
    params,
  );

  if (!Array.isArray(result) || result.length === 0) {
    throw new MoodleAuthenticationError('Unable to retrieve Moodle user profile', 502);
  }

  return result[0];
}

export async function authenticateMoodleUser(
  username: string,
  password: string,
): Promise<MoodleUser> {
  // 1. Request Moodle Web Service token.
  const tokenParams = new URLSearchParams({
    username,
    password,
    service: moodleConfig.service,
  });

  const tokenResult = await postMoodleForm<MoodleTokenResponse>(
    buildMoodleUrl('/login/token.php'),
    tokenParams,
  );

  if (!tokenResult.token) {
    if (tokenResult.errorcode === 'invalidlogin' || tokenResult.error === 'invalidlogin') {
      throw new MoodleAuthenticationError('Invalid Moodle username or password', 401);
    }

    console.error('[MoodleService] Token missing in response:', {
      errorcode: tokenResult.errorcode,
      error: tokenResult.error,
    });
    throw new MoodleAuthenticationError('Moodle could not issue an authentication token', 502);
  }

  // Keep wstoken scoped to this authentication call and never log token or privatetoken.
  const wsToken = tokenResult.token;

  // 2. Retrieve the authenticated Moodle user's information.
  const userParams = new URLSearchParams({
    wstoken: wsToken,
    wsfunction: 'core_webservice_get_site_info',
    moodlewsrestformat: 'json',
  });

  const userResult = await postMoodleForm<MoodleSiteInfoResponse>(
    buildMoodleUrl('/webservice/rest/server.php'),
    userParams,
  );

  if (userResult.exception || !userResult.userid || !userResult.username) {
    console.error('[MoodleService] Site info failed:', {
      exception: userResult.exception,
      errorcode: userResult.errorcode,
    });
    throw new MoodleAuthenticationError('Unable to retrieve Moodle user information', 502);
  }

  console.info('Results:', userResult);

  // 3. Retrieve the authenticated user's complete profile.
  const profile = await getMoodleUserProfile(wsToken, userResult.userid);

  return {
    id: userResult.userid,
    username: userResult.username,
    firstname: profile.firstname ?? '',
    lastname: profile.lastname ?? '',
    email: profile.email ?? '',
    department: profile.department ?? '',
    address: profile.address || undefined,
    phone: profile.phone1 || undefined,
    mobile: profile.phone2 || undefined,
    profilePicture: profile.profileimageurl || undefined,
    city: profile.city || undefined,
    country: profile.country || undefined,
    token: wsToken,
  };
}
