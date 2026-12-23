import { Request, Response, NextFunction } from 'express';
import { createRemoteJWKSet, jwtVerify, errors } from 'jose';
import { User, ROLES, Role } from '../models/User';

export interface AuthUser {
  id?: string;
  email: string;
  name?: string;
  image?: string | null;
  role: Role;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

const getJwks = () => {
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL((process.env.JWKS_URL as string).trim()));
  }
  return jwks;
};

/**
 * Verify the BetterAuth JWT against the client's JWKS endpoint, then load the
 * user from MongoDB by email. The role always comes from the database, never
 * from the token. Returns the AuthUser, or throws an { status, message }.
 */
const authenticate = async (req: AuthRequest): Promise<AuthUser> => {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!token) {
    throw { status: 401, message: 'Unauthorized: No token provided' };
  }

  let payload: Record<string, unknown>;
  try {
    const issuer = (process.env.AUTH_ISSUER as string).trim().replace(/\/$/, '');
    // BetterAuth signs with the issuer/audience set to its base URL
    const verified = await jwtVerify(token, getJwks(), { issuer, audience: issuer });
    payload = verified.payload as Record<string, unknown>;
  } catch (error) {
    if (error instanceof errors.JWTExpired) {
      throw { status: 401, message: 'Unauthorized: Token expired' };
    }
    console.error('JWT verification failed:', error);
    throw { status: 401, message: 'Unauthorized: Invalid token' };
  }

  if (typeof payload.email !== 'string' || !payload.email) {
    throw { status: 401, message: 'Unauthorized: Invalid token payload' };
  }

  const dbUser: any = await User.findOne({ email: payload.email }).lean();
  if (!dbUser) {
    throw { status: 401, message: 'Unauthorized: User not found' };
  }

  return {
    id: dbUser._id ? String(dbUser._id) : typeof payload.id === 'string' ? payload.id : (payload.sub as string | undefined),
    email: dbUser.email ?? payload.email,
    name: dbUser.name ?? (typeof payload.name === 'string' ? payload.name : undefined),
    image: dbUser.image ?? (typeof payload.image === 'string' ? payload.image : null),
    role: ROLES.includes(dbUser.role) ? dbUser.role : 'customer',
  };
};

export const verifyToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    req.user = await authenticate(req);
    next();
  } catch (error: any) {
    return res.status(error?.status ?? 401).json({ message: error?.message ?? 'Unauthorized' });
  }
};

/** Like verifyToken, but anonymous/invalid tokens simply continue without a user. */
export const optionalToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    req.user = await authenticate(req);
  } catch {
    req.user = undefined;
  }
  next();
};

const requireRole = (role: Role, label: string) =>
  (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized: No token provided' });
    }
    if (req.user.role !== role) {
      return res.status(403).json({ message: `Forbidden: ${label} access only` });
    }
    next();
  };

export const verifyRenter = requireRole('customer', 'Customer');
export const verifyOwner = requireRole('owner', 'Owner');
export const verifyAdmin = requireRole('admin', 'Admin');
