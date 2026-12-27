import { Prisma } from "@/lib/generated/prisma";
import { prisma } from "@/lib/prisma";

type CreateUserData = {
  clerkId: string;
  email: string;
  username?: string | null;
  emailVerified?: boolean;
};

export class UserCreationConflictError extends Error {
  constructor(public readonly field: "email" | "username") {
    super(`This ${field} is already associated with another Lumora account.`);
    this.name = "UserCreationConflictError";
  }
}

export function isUniqueConstraintError(
  error: unknown,
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function createUser(data: CreateUserData) {
  try {
    return await prisma.user.create({
      data: {
        clerkId: data.clerkId,
        email: data.email,
        username: data.username ?? null,
        emailVerified: data.emailVerified ?? false,
      },
    });
  } catch (error) {
    if (!isUniqueConstraintError(error)) {
      throw error;
    }

    // A repeated or concurrent event may have created this user already.
    const existingUser = await prisma.user.findUnique({
      where: {
        clerkId: data.clerkId,
      },
    });

    if (existingUser) {
      return existingUser;
    }

    // Never attach a different Clerk identity to an existing email.
    const emailOwner = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (emailOwner) {
      throw new UserCreationConflictError("email");
    }

    // Usernames are also unique in the Lumora database.
    if (data.username) {
      const usernameOwner = await prisma.user.findUnique({
        where: {
          username: data.username,
        },
      });

      if (usernameOwner) {
        throw new UserCreationConflictError("username");
      }
    }

    // Unknown unique-constraint failures must not be hidden.
    throw error;
  }
}
