"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireCurrentUserWithProfile } from "@/lib/auth/require-current-user-with-profile";
import { prisma } from "@/lib/prisma";

const reorderProfileMediaSchema = z.object({
  mediaId: z.string().trim().min(1),
  direction: z.enum(["UP", "DOWN"]),
});

export async function reorderProfileMedia(input: unknown) {
  const user = await requireCurrentUserWithProfile();

  const validation = reorderProfileMediaSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      error: "The photo ordering information is invalid.",
    };
  }

  const { mediaId, direction } = validation.data;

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
          displayOrder: true,
        },
      });

      if (!media) {
        return {
          success: false as const,
          error: "That photo could not be found.",
        };
      }

      const neighbour = await tx.userMedia.findFirst({
        where: {
          userId: user.id,
          deletedAt: null,
          mediaType: "IMAGE",
          displayOrder:
            direction === "UP"
              ? { lt: media.displayOrder }
              : { gt: media.displayOrder },
        },
        orderBy: {
          displayOrder: direction === "UP" ? "desc" : "asc",
        },
        select: {
          id: true,
          displayOrder: true,
        },
      });

      if (!neighbour) {
        return {
          success: true as const,
        };
      }

      await tx.userMedia.update({
        where: {
          id: media.id,
        },
        data: {
          displayOrder: neighbour.displayOrder,
        },
      });

      await tx.userMedia.update({
        where: {
          id: neighbour.id,
        },
        data: {
          displayOrder: media.displayOrder,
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
    console.error("Failed to reorder profile media:", error);

    return {
      success: false,
      error: "We couldn't reorder your photos. Please try again.",
    };
  }
}
