import * as request from 'supertest';
import { createTestApp, resetDatabase, TestContext } from './helpers/test-app';

describe('Auth API (e2e)', () => {
  let ctx: TestContext;
  const http = () => request(ctx.app.getHttpServer());

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  beforeEach(() => resetDatabase(ctx.dataSource));
  afterAll(() => ctx.app.close());

  describe('POST /api/auth/register', () => {
    it('creates a user and returns a token without exposing the password hash', async () => {
      const res = await http()
        .post('/api/auth/register')
        .send({ name: 'Asha', email: 'asha@example.com', password: 'password123' })
        .expect(201);

      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'USER' });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('rejects an invalid email and a short password with 400', async () => {
      const res = await http()
        .post('/api/auth/register')
        .send({ name: 'Asha', email: 'not-an-email', password: 'short' })
        .expect(400);
      expect(res.body.message).toEqual(expect.arrayContaining([expect.stringMatching(/email/i), expect.stringMatching(/password/i)]));
    });

    it('rejects a duplicate email with 409', async () => {
      const body = { name: 'Asha', email: 'asha@example.com', password: 'password123' };
      await http().post('/api/auth/register').send(body).expect(201);
      await http().post('/api/auth/register').send(body).expect(409);
    });

    it('does not allow a client to choose its own role', async () => {
      await http()
        .post('/api/auth/register')
        .send({ name: 'Eve', email: 'eve@example.com', password: 'password123', role: 'ADMIN' })
        .expect(400);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await http()
        .post('/api/auth/register')
        .send({ name: 'Asha', email: 'asha@example.com', password: 'password123' })
        .expect(201);
    });

    it('returns a token for valid credentials', async () => {
      const res = await http()
        .post('/api/auth/login')
        .send({ email: 'asha@example.com', password: 'password123' })
        .expect(200);
      expect(res.body.accessToken).toEqual(expect.any(String));
    });

    it('returns 401 for a wrong password', async () => {
      await http().post('/api/auth/login').send({ email: 'asha@example.com', password: 'wrong-password' }).expect(401);
    });

    it('returns 401 for an unknown email', async () => {
      await http().post('/api/auth/login').send({ email: 'ghost@example.com', password: 'password123' }).expect(401);
    });
  });
});
