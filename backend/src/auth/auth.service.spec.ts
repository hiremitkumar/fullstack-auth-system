import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: {
    findByEmail: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
  };
  let prisma: {
    refreshToken: {
      create: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
  };
  let jwtService: JwtService;
  let configService: ConfigService;

  const mockUser = {
    id: 'user-1',
    name: 'Jane Doe',
    email: 'jane@example.com',
    passwordHash: '',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  };

  beforeEach(async () => {
    mockUser.passwordHash = await bcrypt.hash('StrongPass123', 4);

    usersService = {
      findByEmail: vi.fn(),
      create: vi.fn(),
    };

    prisma = {
      refreshToken: {
        create: vi.fn().mockResolvedValue({}),
        findUnique: vi.fn(),
        update: vi.fn().mockResolvedValue({}),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    };

    jwtService = new JwtService();
    configService = new ConfigService({
      JWT_ACCESS_SECRET: 'test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '7d',
    });

    authService = new AuthService(
      usersService as unknown as UsersService,
      prisma as unknown as PrismaService,
      jwtService,
      configService,
    );
  });

  describe('register', () => {
    it('hashes the password and creates a new user', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockImplementation(
        async (data: { name: string; email: string; passwordHash: string }) => ({
          id: 'user-1',
          name: data.name,
          email: data.email,
          createdAt: new Date(),
        }),
      );

      const result = await authService.register({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'StrongPass123',
      });

      expect(result.user.email).toBe('jane@example.com');
      expect(usersService.create).toHaveBeenCalledTimes(1);
      const createArg = usersService.create.mock.calls[0][0] as {
        passwordHash: string;
      };
      expect(createArg.passwordHash).not.toBe('StrongPass123');
      expect(await bcrypt.compare('StrongPass123', createArg.passwordHash)).toBe(
        true,
      );
    });

    it('throws ConflictException when email already exists', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser);

      await expect(
        authService.register({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'StrongPass123',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns user and token pair and stores hashed refresh token', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser);

      const result = await authService.login({
        email: 'jane@example.com',
        password: 'StrongPass123',
      });

      expect(result.user).toEqual({
        id: mockUser.id,
        name: mockUser.name,
        email: mockUser.email,
        createdAt: mockUser.createdAt,
      });
      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
      const savedToken = prisma.refreshToken.create.mock.calls[0][0].data as {
        tokenHash: string;
      };
      expect(savedToken.tokenHash).not.toBe(result.refreshToken);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser);

      await expect(
        authService.login({
          email: 'jane@example.com',
          password: 'WrongPassword',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('rotates refresh token and returns a new token pair', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser);
      const loginResult = await authService.login({
        email: 'jane@example.com',
        password: 'StrongPass123',
      });

      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        tokenHash: 'hash',
        userId: mockUser.id,
        user: mockUser,
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: null,
      });

      const refreshed = await authService.refresh(loginResult.refreshToken);

      expect(refreshed.accessToken).toBeTruthy();
      expect(refreshed.refreshToken).toBeTruthy();
      expect(refreshed.refreshToken).not.toBe(loginResult.refreshToken);
      expect(prisma.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'rt-1' },
        data: { revokedAt: expect.any(Date) },
      });
    });

    it('throws UnauthorizedException when refresh token is revoked', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser);
      const loginResult = await authService.login({
        email: 'jane@example.com',
        password: 'StrongPass123',
      });

      prisma.refreshToken.findUnique.mockResolvedValue({
        id: 'rt-1',
        tokenHash: 'hash',
        userId: mockUser.id,
        user: mockUser,
        expiresAt: new Date(Date.now() + 60_000),
        revokedAt: new Date(),
      });

      await expect(
        authService.refresh(loginResult.refreshToken),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('revokes the refresh token in the database', async () => {
      await authService.logout('some-refresh-token');

      expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { tokenHash: expect.any(String), revokedAt: null },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });
});
