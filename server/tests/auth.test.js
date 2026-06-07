process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'testjwtsecret1234567890testjwtsecret1234567890';
process.env.JWT_REFRESH_SECRET = 'testjwtrefreshsecret1234567890testjwtrefreshsecret1234567890';

// Mock DB connection, workers, and Redis setup to avoid actual server side sockets/redis during testing
jest.mock('../config/db', () => jest.fn());
jest.mock('../workers/worker', () => jest.fn());
jest.mock('../config/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
}));

const request = require('supertest');
const { app } = require('../server');
const User = require('../models/User');

// Mock mongoose User model
jest.mock('../models/User');

describe('Auth Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const mockUserData = {
        name: 'Test Student',
        email: 'student@smartlms.io',
        password: 'password123',
        role: 'student'
      };

      // Mock User.findOne to return null (meaning email is available)
      User.findOne.mockResolvedValue(null);

      // Mock User.create to return a saved user object
      User.create.mockResolvedValue({
        _id: 'mockUserId123',
        name: mockUserData.name,
        email: mockUserData.email,
        role: mockUserData.role,
        verified: false,
        verificationToken: 'mockVerificationToken'
      });

      const response = await request(app)
        .post('/api/auth/register')
        .send(mockUserData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('successful');
      expect(response.body.user).toBeDefined();
      expect(response.body.user.email).toBe(mockUserData.email);
      expect(User.findOne).toHaveBeenCalledWith({ email: mockUserData.email });
      expect(User.create).toHaveBeenCalled();
    });

    it('should return 400 if email is already registered', async () => {
      const mockUserData = {
        name: 'Test Student',
        email: 'student@smartlms.io',
        password: 'password123'
      };

      // Mock User.findOne to return an existing user
      User.findOne.mockResolvedValue({ email: mockUserData.email });

      const response = await request(app)
        .post('/api/auth/register')
        .send(mockUserData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('already registered');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should authenticate user and return tokens', async () => {
      const mockLoginData = {
        email: 'student@smartlms.io',
        password: 'password123'
      };

      const mockMatchPassword = jest.fn().mockResolvedValue(true);
      const mockSave = jest.fn().mockResolvedValue(true);

      const mockUser = {
        _id: 'mockUserId123',
        name: 'Test Student',
        email: 'student@smartlms.io',
        role: 'student',
        verified: true,
        refreshTokens: [],
        matchPassword: mockMatchPassword,
        save: mockSave
      };

      // Mock User.findOne to return user with select chaining
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser)
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send(mockLoginData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.accessToken).toBeDefined();
      expect(response.body.refreshToken).toBeDefined();
      expect(mockMatchPassword).toHaveBeenCalledWith(mockLoginData.password);
      expect(mockSave).toHaveBeenCalled();
    });

    it('should return 401 for incorrect credentials', async () => {
      const mockLoginData = {
        email: 'student@smartlms.io',
        password: 'wrongpassword'
      };

      const mockMatchPassword = jest.fn().mockResolvedValue(false);
      const mockUser = {
        email: 'student@smartlms.io',
        matchPassword: mockMatchPassword
      };

      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser)
      });

      const response = await request(app)
        .post('/api/auth/login')
        .send(mockLoginData);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Invalid email or password');
    });
  });
});
