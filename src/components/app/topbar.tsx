"use client";
import Link from "next/link";
import { LogOutIcon } from "lucide-react";

export function Topbar({ email, role }: { email: string; role: string }) {
  return (
    <header className="border-b border-border px-6 py-3 flex items-center justify-end gap-4">
      <span className="text-sm text-muted-foreground">
        {email}
      </span>
      {role && (
        <span className="text-xs bg-muted rounded px-2 py-1">
          {role}
        </span>
      )}
      <Link href="/api/auth/signout" className="text-sm text-muted-foreground hover:text-foreground">
        <LogOutIcon className="h-4 w-4 inline mr-1" />
        Logout
      </Link>
    </header>
  );
}
