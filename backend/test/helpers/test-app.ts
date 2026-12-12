import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { Clock } from '../../src/common/clock';
import { FixedClock } from '../fakes/fixed-clock';

export interface TestContext {
  app: INestApplication;
  clock: FixedClock;
  dataSource: DataSource;
}

/** Boots the real application against the test Postgres database with a controllable clock. */
export async function createTestApp(): Promise<TestContext> {
  const clock = new FixedClock(); // 2026-06-01T10:00:00Z
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(Clock)
    .useValue(clock)
    .compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return { app, clock, dataSource: app.get(DataSource) };
}

/** Empties every table so each test starts from a clean slate. */
export async function resetDatabase(dataSource: DataSource): Promise<void> {
  const tables = dataSource.entityMetadatas.map((m) => `"${m.tableName}"`).join(', ');
  await dataSource.query(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE`);
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

let counter = 0;

/** Registers a fresh user through the API and returns their token and profile. */
export async function registerUser(app: INestApplication, name = 'Test User') {
  const email = `user${++counter}@example.com`;
  const res = await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({ name, email, password: 'password123' })
    .expect(201);
  return { token: res.body.accessToken as string, user: res.body.user, email };
}

/** Registers a user, promotes them to ADMIN in the database and logs in again. */
export async function registerAdmin({ app, dataSource }: TestContext) {
  const { email } = await registerUser(app, 'Admin User');
  await dataSource.query(`UPDATE users SET role = 'ADMIN' WHERE email = $1`, [email]);
  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email, password: 'password123' })
    .expect(200);
  return { token: res.body.accessToken as string, user: res.body.user };
}
