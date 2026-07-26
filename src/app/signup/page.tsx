"use client";
import { SignupForm } from "@/components/forms/signup-form";

export default function SignupPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
      <div className="max-w-md w-full bg-card rounded-xl p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-center">Sign Up</h1>
        <div className="mt-6">
          <SignupForm />
        </div>
        <p className="mt-6 text-center text-sm">
          Already have an account?{" "}
          <a href="/login" className="text-primary hover:underline">
            Login
          </a>
        </p>
      </div>
    </div>
  );
}
