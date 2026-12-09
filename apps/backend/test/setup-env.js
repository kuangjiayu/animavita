process.env.JWT_REFRESH_TOKEN_EXPIRATION = '14d';
process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
process.env.JWT_ACCESS_TOKEN_EXPIRATION = '15m';

// mongodb-memory-server takes longer than the 5s default to boot,
// so raise the timeout once here instead of in every spec file.
jest.setTimeout(120000);
