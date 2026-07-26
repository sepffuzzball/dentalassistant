import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      practiceId: string;
      role: "OWNER" | "ADMIN" | "ANALYST";
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    practiceId: string;
    role: "OWNER" | "ADMIN" | "ANALYST";
  }
}
