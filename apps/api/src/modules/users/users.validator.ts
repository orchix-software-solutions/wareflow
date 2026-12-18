import { z } from "zod";
import { listQuerySchema } from "@/types/common";

export const userIdParamSchema = z.object({ id: z.string().uuid("Invalid user id") });

const password = z.string().min(8, "Password must be at least 8 characters").max(200);

export const listUsersQuerySchema = listQuerySchema.extend({
  roleId: z.string().uuid().optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export const createUserSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  roleId: z.string().uuid("Invalid role id"),
  password,
});

export const updateUserSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  roleId: z.string().uuid("Invalid role id").optional(),
  isActive: z.boolean().optional(),
});

export const resetPasswordSchema = z.object({ password });

export type UserIdParam = z.infer<typeof userIdParamSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
