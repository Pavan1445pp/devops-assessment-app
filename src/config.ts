export interface Config {
  port: number;
  host: string;
  appEnv: string;
  appSecret: string;
  databaseUrl?: string;
}

export class ConfigError extends Error {}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const problems: string[] = [];

  const appSecret = env.APP_SECRET ?? '';
  if (appSecret === '') {
    problems.push('APP_SECRET is not set. Set it to a random value of at least 16 characters (for example: openssl rand -hex 32).');
  } else if (appSecret.length < 16) {
    problems.push(`APP_SECRET is too short (${appSecret.length} characters). Use at least 16.`);
  }

  const portText = env.PORT ?? '3000';
  const port = Number(portText);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    problems.push(`PORT must be a whole number from 1 to 65535, got "${portText}".`);
  }

  const databaseUrl = env.DATABASE_URL?.trim() || undefined;
  if (databaseUrl && !/^postgres(ql)?:\/\//.test(databaseUrl)) {
    problems.push('DATABASE_URL must start with postgres:// or postgresql://.');
  }

  if (problems.length > 0) {
    throw new ConfigError(`The app cannot start:\n  - ${problems.join('\n  - ')}`);
  }

  return {
    port,
    host: env.HOST?.trim() || '127.0.0.1',
    appEnv: env.APP_ENV?.trim() || 'development',
    appSecret,
    databaseUrl,
  };
}
