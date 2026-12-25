import { getDatabaseUserId } from "@/lib/auth/get-database-user-id";
import { prisma } from "@/lib/prisma";

export async function getCurrentUserWithProfile() {
  const userId = await getDatabaseUserId();

  if (!userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: {
      clerkId: userId,
    },
    include: {
      profile: true,
    },
  });
}
