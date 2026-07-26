import { AuthOptions } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

export const authOptions: AuthOptions = {
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "demo@dentalassistant.local" },
        password: { label: "Password", type: "password", placeholder: "DemoPassword123!" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        const user = await prisma.user.findUnique({ where: { email: credentials.email } });
        if (!user) return null;
        const match = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!match) return null;
        return { id: user.id, name: user.name, email: user.email, practiceId: user.practiceId, role: user.role };
      },
    }),
  ],
  callbacks: {
    jwt: function(params: any) { const { token, user } = params; if (user) { token.id = user.id; token.practiceId = user.practiceId; token.role = user.role; } return token; },
    session: function(params: any) { const { session, token } = params; session.user = { ...session.user, id: token.id, practiceId: token.practiceId, role: token.role }; return session; },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
};
