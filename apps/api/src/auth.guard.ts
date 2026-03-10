import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { verify } from 'jsonwebtoken';
import { AuthPayload } from './types';

const DEMO_SECRET = process.env.JWT_SECRET ?? 'gerts-demo-secret';

export type AuthenticatedRequest = Request & {
  user: AuthPayload;
  headers: Record<string, string | string[] | undefined>;
};

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;

    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }

    const token = header.slice(7);

    try {
      request.user = verify(token, DEMO_SECRET) as AuthPayload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}

export function getJwtSecret() {
  return DEMO_SECRET;
}
