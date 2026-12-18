"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { useRegister } from "@/hooks/auth";
import { ApiError } from "@/services/api-client";

// Mirrors apps/api auth.validator.ts registerSchema + shared passwordSchema
const schema = z
  .object({
    organizationName: z
      .string()
      .trim()
      .min(2, "Company name must be at least 2 characters")
      .max(100, "Company name is too long"),
    firstName: z.string().trim().min(1, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[a-z]/, "Password must contain a lowercase letter")
      .regex(/[A-Z]/, "Password must contain an uppercase letter")
      .regex(/[0-9]/, "Password must contain a number"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const { mutateAsync: registerUser } = useRegister();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      organizationName: "",
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async ({ confirmPassword: _c, ...payload }: Values) => {
    try {
      await registerUser(payload);
    } catch (error) {
      console.error("[register]", error);
      const message = error instanceof ApiError ? error.message : "Something went wrong";
      if (error instanceof ApiError && error.statusCode === 409) {
        setError("email", { message });
      }
      toast.error({ title: "Sign up failed", description: message });
      return;
    }
    // The account exists from here on: never report a failure, just go in.
    toast.success({ title: "Account created", description: "Welcome to WareFlow." });
    router.push("/dashboard");
  };

  const eye = (
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      aria-label={showPassword ? "Hide password" : "Show password"}
      className="text-slate-400 transition-colors hover:text-slate-600"
    >
      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );

  return (
    <div className="w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-brand-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">Set up your company workspace on WareFlow.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
        <Input
          label="Company name"
          placeholder="Acme Traders"
          autoComplete="organization"
          leftIcon={<Building2 className="h-4 w-4" />}
          error={errors.organizationName?.message}
          required
          {...register("organizationName")}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="First name"
            autoComplete="given-name"
            leftIcon={<User className="h-4 w-4" />}
            error={errors.firstName?.message}
            required
            {...register("firstName")}
          />
          <Input
            label="Last name"
            autoComplete="family-name"
            error={errors.lastName?.message}
            required
            {...register("lastName")}
          />
        </div>
        <Input
          label="Email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          leftIcon={<Mail className="h-4 w-4" />}
          error={errors.email?.message}
          required
          {...register("email")}
        />
        <Input
          label="Password"
          type={showPassword ? "text" : "password"}
          placeholder="••••••••"
          autoComplete="new-password"
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={eye}
          error={errors.password?.message}
          required
          {...register("password")}
        />
        <Input
          label="Confirm password"
          type={showPassword ? "text" : "password"}
          placeholder="••••••••"
          autoComplete="new-password"
          leftIcon={<Lock className="h-4 w-4" />}
          error={errors.confirmPassword?.message}
          required
          {...register("confirmPassword")}
        />

        <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-slate-500">
        Already have an account?{" "}
        <Link href="/" className="font-medium text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
