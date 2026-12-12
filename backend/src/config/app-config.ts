/** Central place that reads environment configuration (12-factor style). */
export interface AppConfig {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  admin: { name: string; email?: string; password?: string };
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const isProd = env.NODE_ENV === 'production';
  if (isProd && !env.JWT_SECRET) throw new Error('JWT_SECRET must be set in production');

  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: env.DATABASE_URL ?? 'postgres://ticket:ticket@localhost:5432/ticket_dev',
    jwtSecret: env.JWT_SECRET ?? 'dev-only-secret-change-me',
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '12h',
    bcryptRounds: env.NODE_ENV === 'test' ? 4 : 10,
    admin: { name: env.ADMIN_NAME ?? 'Administrator', email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD },
  };
}
