"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireCurrentUserWithProfile } from "@/lib/auth/require-current-user-with-profile";
import { prisma } from "@/lib/prisma";

const setPrimaryProfileMediaSchema = z.object({
  mediaId: z.string().trim().min(1),
});

export async function setPrimaryProfileMedia(input: unknown) {
  const user = await requireCurrentUserWithProfile();

  const validation = setPrimaryProfileMediaSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      error: "The selected photo information is invalid.",
    };
  }

  const { mediaId } = validation.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Serialize profile media changes from this user.
      await tx.$queryRaw`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${user.id}, 0)
        )
      `;

      const media = await tx.userMedia.findFirst({
        where: {
          id: mediaId,
          userId: user.id,
          deletedAt: null,
          mediaType: "IMAGE",
        },
        select: {
          id: true,
          isProfilePhoto: true,
        },
      });

      if (!media) {
        return {
          success: false as const,
          error: "That photo could not be found.",
        };
      }

      if (media.isProfilePhoto) {
        return {
          success: true as const,
        };
      }

      await tx.userMedia.updateMany({
        where: {
          userId: user.id,
          deletedAt: null,
          mediaType: "IMAGE",
          isProfilePhoto: true,
        },
        data: {
          isProfilePhoto: false,
        },
      });

      await tx.userMedia.update({
        where: {
          id: media.id,
        },
        data: {
          isProfilePhoto: true,
        },
      });

      return {
        success: true as const,
      };
    });

    if (!result.success) {
      return result;
    }

    revalidatePath("/profile");
    revalidatePath("/profile/edit");

    return result;
  } catch (error) {
    console.error("Failed to set primary profile photo:", error);

    return {
      success: false,
      error: "We couldn't update your primary photo. Please try again.",
    };
  }
}
