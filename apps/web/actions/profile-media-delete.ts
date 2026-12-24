"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireCurrentUserWithProfile } from "@/lib/auth/require-current-user-with-profile";
import { cloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";

const deleteProfileMediaSchema = z.object({
  mediaId: z.string().trim().min(1),
});

export async function deleteProfileMedia(input: unknown) {
  const user = await requireCurrentUserWithProfile();

  const validation = deleteProfileMediaSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      error: "The photo information is invalid.",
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
      });

      if (!media) {
        return {
          success: false as const,
          error: "That photo could not be found.",
        };
      }

      const expectedFolder = `lumora/profiles/${user.id}/`;

      if (!media.publicId.startsWith(expectedFolder)) {
        return {
          success: false as const,
          error: "This photo does not belong to your profile.",
        };
      }

      await tx.userMedia.update({
        where: {
          id: media.id,
        },
        data: {
          deletedAt: new Date(),
          isProfilePhoto: false,
        },
      });

      if (media.isProfilePhoto) {
        const replacement = await tx.userMedia.findFirst({
          where: {
            userId: user.id,
            deletedAt: null,
            mediaType: "IMAGE",
            id: {
              not: media.id,
            },
          },
          orderBy: {
            displayOrder: "asc",
          },
          select: {
            id: true,
          },
        });

        if (replacement) {
          await tx.userMedia.update({
            where: {
              id: replacement.id,
            },
            data: {
              isProfilePhoto: true,
            },
          });
        }
      }

      return {
        success: true as const,
        publicId: media.publicId,
      };
    });

    if (!result.success) {
      return result;
    }

    // Cloudinary cleanup happens after the database transaction.
    // A cleanup failure does not undo the profile deletion.
    try {
      const cloudinaryResult = await cloudinary.uploader.destroy(
        result.publicId,
        {
          invalidate: true,
          resource_type: "image",
          type: "upload",
        },
      );

      if (
        cloudinaryResult.result !== "ok" &&
        cloudinaryResult.result !== "not found"
      ) {
        console.error(
          "Profile photo deleted from database, but Cloudinary cleanup failed:",
          result.publicId,
          cloudinaryResult.result,
        );
      }
    } catch (cleanupError) {
      console.error(
        "Profile photo deleted from database, but Cloudinary cleanup failed:",
        result.publicId,
        cleanupError,
      );
    }

    revalidatePath("/profile");
    revalidatePath("/profile/edit");

    return {
      success: true,
    };
  } catch (error) {
    console.error("Failed to delete profile media:", error);

    return {
      success: false,
      error: "We couldn't delete your photo. Please try again.",
    };
  }
}
