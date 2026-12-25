"use server";

import { getDatabaseUserId } from "@/lib/auth/get-database-user-id";

import { prisma } from "@/lib/prisma";

export async function updateLastActiveAt() {
  try {
    const databaseUserId = await getDatabaseUserId();

    if (!databaseUserId) {
      return { success: false };
    }

    const result = await prisma.user.updateMany({
      where: {
        clerkId: databaseUserId,
        deletedAt: null,
      },
      data: {
        lastActiveAt: new Date(),
      },
    });

    return {
      success: result.count > 0,
    };
  } catch (error) {
    console.error("❌ Failed to update last active time:", error);

    return {
      success: false,
    };
  }
}
