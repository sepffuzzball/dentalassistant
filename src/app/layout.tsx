import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dental Assistant - Financial Analytics",
  description: "Multi-practice dental financial management and analytics platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
