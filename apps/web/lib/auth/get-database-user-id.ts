import { auth } from "@clerk/nextjs/server";

export async function getDatabaseUserId() {
  const { userId, sessionClaims } = await auth();

  if (!userId) {
    return null;
  }

  const databaseUserId = sessionClaims.userId;

  return typeof databaseUserId === "string" && databaseUserId.trim()
    ? databaseUserId
    : userId;
}
