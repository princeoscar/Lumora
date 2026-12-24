"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireCurrentUserWithProfile } from "@/lib/auth/require-current-user-with-profile";
import { cloudinary } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { MAX_PROFILE_PHOTOS } from "@/lib/profile/constants";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_FORMATS = new Set(["jpg", "jpeg", "png", "webp"]);

const profileMediaSchema = z.object({
  publicId: z.string().trim().min(1).max(500),
  secureUrl: z.url(),
  resourceType: z.literal("image"),
});

export async function addProfileMedia(input: unknown) {
  const user = await requireCurrentUserWithProfile();

  const validation = profileMediaSchema.safeParse(input);

  if (!validation.success) {
    return {
      success: false,
      error: "The uploaded image information is invalid.",
    };
  }

  const { publicId } = validation.data;
  const expectedFolder = `lumora/profiles/${user.id}/`;

  if (!publicId.startsWith(expectedFolder)) {
    return {
      success: false,
      error: "This image does not belong to your profile.",
    };
  }

  let verifiedPublicId: string | null = null;
  let mediaSaved = false;

  try {
    const cloudinaryResource = await cloudinary.api.resource(publicId, {
      resource_type: "image",
      type: "upload",
    });

    if (
      cloudinaryResource.public_id !== publicId ||
      cloudinaryResource.resource_type !== "image" ||
      cloudinaryResource.type !== "upload" ||
      !cloudinaryResource.secure_url
    ) {
      return {
        success: false,
        error: "We couldn't verify this uploaded image.",
      };
    }

    verifiedPublicId = cloudinaryResource.public_id;

    const format = cloudinaryResource.format.toLowerCase();

    if (!ACCEPTED_FORMATS.has(format)) {
      await cloudinary.uploader.destroy(cloudinaryResource.public_id, {
        resource_type: "image",
        type: "upload",
      });

      return {
        success: false,
        error: "Only JPG, PNG, and WebP images are allowed.",
      };
    }

    if (
      !Number.isSafeInteger(cloudinaryResource.bytes) ||
      cloudinaryResource.bytes <= 0 ||
      cloudinaryResource.bytes > MAX_FILE_SIZE
    ) {
      await cloudinary.uploader.destroy(cloudinaryResource.public_id, {
        resource_type: "image",
        type: "upload",
      });

      return {
        success: false,
        error: "Your image must be 10 MB or smaller.",
      };
    }

    if (cloudinaryResource.secure_url !== validation.data.secureUrl) {
      await cloudinary.uploader.destroy(cloudinaryResource.public_id, {
        resource_type: "image",
        type: "upload",
      });

      return {
        success: false,
        error: "The uploaded image information could not be verified.",
      };
    }

    const result = await prisma.$transaction(async (tx) => {
      // Serialize profile uploads from this user.
      await tx.$queryRaw`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${user.id}, 0)
        )
      `;

      const mediaCount = await tx.userMedia.count({
        where: {
          userId: user.id,
          deletedAt: null,
          mediaType: "IMAGE",
        },
      });

      if (mediaCount >= MAX_PROFILE_PHOTOS) {
        return {
          success: false as const,
          error: `You can have up to ${MAX_PROFILE_PHOTOS} profile photos.`,
        };
      }

      const lastMedia = await tx.userMedia.findFirst({
        where: {
          userId: user.id,
          deletedAt: null,
          mediaType: "IMAGE",
        },
        orderBy: {
          displayOrder: "desc",
        },
        select: {
          displayOrder: true,
        },
      });

      const nextDisplayOrder = (lastMedia?.displayOrder ?? -1) + 1;

      const media = await tx.userMedia.create({
        data: {
          userId: user.id,
          url: cloudinaryResource.secure_url,
          publicId: cloudinaryResource.public_id,
          mediaType: "IMAGE",
          isProfilePhoto: mediaCount === 0,
          isVerified: false,
          displayOrder: nextDisplayOrder,
        },
      });

      return {
        success: true as const,
        media,
      };
    });

    if (!result.success) {
      await cloudinary.uploader.destroy(cloudinaryResource.public_id, {
        resource_type: "image",
        type: "upload",
      });

      return result;
    }
    mediaSaved = true;

    revalidatePath("/profile");
    revalidatePath("/profile/edit");

    return result;
  } catch (error) {
    console.error("Failed to save profile media:", error);

    // Best-effort cleanup of an uploaded asset that wasn't saved.
    const publicIdToDelete = verifiedPublicId;

    if (publicIdToDelete && !mediaSaved) {
      try {
        await cloudinary.uploader.destroy(publicIdToDelete, {
          resource_type: "image",
          type: "upload",
        });
      } catch (cleanupError) {
        console.error(
          "Failed to clean up rejected profile media:",
          cleanupError,
        );
      }
    }

    return {
      success: false,
      error: "We couldn't save this photo to your profile. Please try again.",
    };
  }
}
