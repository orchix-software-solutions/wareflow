import { db, users, withOrg, withNewOrg, type Otp, type Role, type User } from "@wareflow/db";
import { eq, or } from "drizzle-orm";
import {
  AuthenticationError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "@/core";
import { comparePassword, generateOtp, getOtpExpiry, hashPassword, signAccessToken } from "@/infra";
import {
  createUser,
  findUserById,
  findUserByIdentifier,
  updateUserLastLogin,
  updateUserPassword,
} from "../users/users.repository";
import { consumeOtp, createOtp, findActiveOtpForUser } from "../otps/otps.repository";
import { findRoleById, findRoleByName } from "../roles/roles.repository";
import {
  createOrganization,
  findOrganizationById,
} from "../organizations/organizations.repository";
import { seedBranding } from "@/seeders/branding.seeder";
import { seedNewOrganization } from "@/seeders/seed-manager";
import { seedStarterRoles } from "../roles/roles.seed";
import { loadRolePermissions } from "@/infra/permissions";
import { logger } from "@/core";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyOtpInput,
} from "./auth.validator";

type SafeUser = Omit<User, "password" | "role"> & {
  role: Role | null;
  organization: { id: string; name: string };
  /** RBAC permissions of the user's role (Owner: all). */
  permissions: string[];
};

interface LoginResult {
  accessToken: string;
  user: SafeUser;
}

async function toSafeUser(user: User, role: Role | null | undefined): Promise<SafeUser> {
  const { password, ...safeUser } = user;
  void password;
  const org = await findOrganizationById(user.organizationId);
  return {
    ...safeUser,
    role: role ?? null,
    organization: { id: user.organizationId, name: org?.name ?? "" },
    permissions: role ? [...(await loadRolePermissions(user.organizationId, role.id))] : [],
  };
}

/** users is RLS-exempt but roles is not, so the role is read inside the user's tenant. */
function loadRole(user: User): Promise<Role | undefined> {
  return withOrg(user.organizationId, () => findRoleById(user.role));
}

function issueResult(user: User, role: Role): Promise<LoginResult> {
  return toSafeUser(user, role).then((safe) => ({
    accessToken: signAccessToken({
      sub: user.id,
      username: user.username,
      email: user.email,
      role: role.name,
      orgId: user.organizationId,
    }),
    user: safe,
  }));
}

/** Finds the user for an identifier and their currently active OTP, validating both exist and match. */
async function findUserWithValidOtp(
  identifier: string,
  otp: string,
): Promise<{ user: User; activeOtp: Otp }> {
  const user = await findUserByIdentifier(identifier);
  if (!user) {
    throw new NotFoundError("User");
  }

  const activeOtp = await findActiveOtpForUser(user.id);
  if (!activeOtp) {
    throw new BadRequestError("Invalid or expired OTP");
  }

  const isOtpValid = await comparePassword(otp, activeOtp.codeHash);
  if (!isOtpValid) {
    throw new BadRequestError("Invalid or expired OTP");
  }

  return { user, activeOtp };
}

export async function login(input: LoginInput): Promise<LoginResult> {
  const user = await findUserByIdentifier(input.identifier);

  if (!user || !(await comparePassword(input.password, user.password))) {
    throw new AuthenticationError("Invalid credentials");
  }

  if (!user.isActive) {
    throw new ForbiddenError("Account is inactive");
  }

  const role = await loadRole(user);
  if (!role) {
    throw new ForbiddenError("Account has no role");
  }

  await updateUserLastLogin(user.id);

  return issueResult(user, role);
}

/** GET /auth/me: current user with their role and organization. */
export async function getCurrentUser(userId: string): Promise<SafeUser> {
  const user = await findUserById(userId);
  if (!user) {
    throw new NotFoundError("User");
  }
  return toSafeUser(user, user.role);
}

/**
 * Self-service sign-up: one transaction creates the organization, sets it as the tenant, seeds
 * its reference data and creates the owner user. Email (also used as username) is globally unique.
 */
export async function register(
  input: RegisterInput,
  log: { info: (o: unknown, m?: string) => void; warn: (o: unknown, m?: string) => void } = logger,
): Promise<LoginResult> {
  const [taken] = await db
    .select({ id: users.id })
    .from(users)
    .where(or(eq(users.email, input.email), eq(users.username, input.email)));
  if (taken) {
    throw new ConflictError("An account with this email already exists");
  }

  const passwordHash = await hashPassword(input.password);

  let created: { org: { id: string }; user: User; role: Role };
  try {
    created = await withNewOrg(
      () => createOrganization(input.organizationName),
      async (org) => {
        await seedNewOrganization(log, { companyName: org.name, email: input.email });
        await seedStarterRoles();
        const role = await findRoleByName("Owner");
        const user = await createUser({
          username: input.email,
          email: input.email,
          password: passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          role: role!.id,
          organizationId: org.id,
        });
        return { org, user: user!, role: role! };
      },
    );
  } catch (err) {
    // Lost a race with a concurrent sign-up for the same email.
    if ((err as { code?: string }).code === "23505") {
      throw new ConflictError("An account with this email already exists");
    }
    throw err;
  }

  // Best effort, after commit: storage outages must not fail registration.
  await withOrg(created.org.id, () => seedBranding(log, created.org.id)).catch((err) =>
    log.warn({ err }, "Branding seed failed for new organization"),
  );

  return issueResult(created.user, created.role);
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<void> {
  const user = await findUserByIdentifier(input.identifier);
  if (!user) {
    throw new NotFoundError("User");
  }

  const otp = generateOtp();
  const codeHash = await hashPassword(otp);

  await createOtp({ user: user.id, codeHash, expiresAt: getOtpExpiry() });
}

export async function verifyOtp(input: VerifyOtpInput): Promise<void> {
  await findUserWithValidOtp(input.identifier, input.otp);
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  const { user, activeOtp } = await findUserWithValidOtp(input.identifier, input.otp);

  const passwordHash = await hashPassword(input.newPassword);
  await updateUserPassword(user.id, passwordHash);
  await consumeOtp(activeOtp.id);
}

export async function logout(): Promise<void> {
  return;
}
