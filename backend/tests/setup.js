// Runs before every test file. Forces safe, fake settings so tests never read
// your real .env values or touch your real database.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'test-secret-test-secret-test';
process.env.JWT_EXPIRES_IN = '1h';
