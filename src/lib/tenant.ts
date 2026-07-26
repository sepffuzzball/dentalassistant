import "server-only";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth";

export async function getSessionPractice() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.practiceId) throw new Error("No practiceId in session");
  return session.user.practiceId;
}

export async function getSessionRole() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.role) throw new Error("No role in session");
  return session.user.role;
}

export async function requireOwner() {
  const role = await getSessionRole();
  if (role !== "OWNER") throw new Error("Only owner can perform this action");
}

export async function requireAdminOrOwner() {
  const role = await getSessionRole();
  if (role !== "ADMIN" && role !== "OWNER") throw new Error("Only admin/owner can perform this action");
}

export async function tenantQuery<T>(query: (practiceId: string) => Promise<T>): Promise<T> {
  const practiceId = await getSessionPractice();
  return query(practiceId);
}

export async function tenantRead<R>(table: { findMany: (args: any) => Promise<R[]> }, where: any): Promise<R[]> {
  const practiceId = await getSessionPractice();
  return table.findMany({ ...where, where: { ...where.where, practiceId } });
}

export async function tenantUpdate<R>(table: { update: (args: any) => Promise<R> }, where: any, data: any): Promise<R> {
  const practiceId = await getSessionPractice();
  return table.update({
    where: { ...where, practiceId },
    data,
  });
}

export async function tenantCreate<R>(table: { create: (args: any) => Promise<R> }, data: any): Promise<R> {
  const practiceId = await getSessionPractice();
  return table.create({ data: { ...data, practiceId } });
}
