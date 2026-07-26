"use client";
import { LoginForm } from "@/components/forms/login-form";

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
      <div className="max-w-md w-full bg-card rounded-xl p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-center">Login</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Demo: demo@dentalassistant.local / DemoPassword123!
        </p>
        <div className="mt-6">
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-sm">
          No account?{" "}
          <a href="/signup" className="text-primary hover:underline">
            Sign up
          </a>
        </p>
      </div>
    </div>
  );
}
