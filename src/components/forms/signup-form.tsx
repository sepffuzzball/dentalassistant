"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signupSchema } from "@/lib/validation";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function SignupForm() {
  const [error, setError] = useState("");
  const router = useRouter();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (data: any) => {
    const res = await fetch("/api/signup", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      setError("Error creating account");
      return;
    }
    const json = await res.json();
    if (json.error) {
      setError(json.error);
      return;
    }
    router.push("/login");
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="text-sm">Practice Name</label>
        <input
          {...register("practiceName")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.practiceName && <p className="text-xs text-destructive mt-1">{errors.practiceName.message}</p>}
      </div>
      <div>
        <label className="text-sm">Your Name</label>
        <input
          {...register("name")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.name && <p className="text-xs text-destructive mt-1">{errors.name.message}</p>}
      </div>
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
        <label className="text-sm">Password (min 10 char)</label>
        <input
          type="password"
          {...register("password")}
          className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background"
        />
        {errors.password && <p className="text-xs text-destructive mt-1">{errors.password.message}</p>}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <button type="submit" className="w-full bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm hover:opacity-90">
        Create Account
      </button>
    </form>
  );
}
