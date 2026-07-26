import Link from "next/link";

export function Header() {
  return (
    <header className="border-b border-border">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold text-primary">Dental Assistant</Link>
        <nav className="flex gap-4">
          <Link href="/pricing" className="text-sm hover:text-primary">Pricing</Link>
          <Link href="/login" className="text-sm hover:text-primary">Login</Link>
          <Link href="/signup" className="text-sm bg-primary text-primary-foreground rounded-md px-4 py-2 hover:opacity-90">
            Sign Up
          </Link>
        </nav>
      </div>
    </header>
  );
}
