"use client";
import { useForm } from "react-hook-form";
import { signIn } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema } from "@/lib/validation";
import { useState } from "react";

export function LoginForm() {
  const [error, setError] = useState("");

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: any) => {
    const result = await signIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    });
    if (result?.error) {
      setError("Invalid credentials");
    } else {
      window.location.href = "/app/dashboard";
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="text-sm">Email</label>
        <input
          type="email"
          {...register("email")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.email && <p className="text-xs text-destructive mt-1">{errors.email.message}</p>}
      </div>
      <div>
        <label className="text-sm">Password</label>
        <input
          type="password"
          {...register("password")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.password && <p className="text-xs text-destructive mt-1">{errors.password.message}</p>}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <button type="submit" className="w-full bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm hover:opacity-90">
        Login
      </button>
    </form>
  );
}
