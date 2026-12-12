// Loaded by Jest before every test file: points the app at the dedicated test database.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://ticket:ticket@localhost:5432/ticket_test';
process.env.JWT_SECRET = 'e2e-test-secret';
