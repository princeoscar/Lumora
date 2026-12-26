import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getDatabaseUserId } from "@/lib/auth/get-database-user-id";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const { userId, sessionClaims } = await auth();

    if (!userId) {
      return NextResponse.json(
        { authenticated: false },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    const customDatabaseUserId = sessionClaims.userId;

    const hasCustomDatabaseUserId =
      typeof customDatabaseUserId === "string" &&
      customDatabaseUserId.trim().length > 0;

    const databaseUserId = await getDatabaseUserId();

    if (!databaseUserId) {
      return NextResponse.json(
        {
          authenticated: true,
          hasDatabaseUserId: false,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const [resolvedUser, clerkUser] = await Promise.all([
      prisma.user.findUnique({
        where: { clerkId: databaseUserId },
        select: {
          onboardingCompleted: true,
          deletedAt: true,
          accountStatus: true,
          profile: {
            select: {
              deletedAt: true,
            },
          },
        },
      }),
      prisma.user.findUnique({
        where: { clerkId: userId },
        select: { id: true },
      }),
    ]);

    return NextResponse.json(
      {
        authenticated: true,
        hasDatabaseUserId: true,
        hasCustomDatabaseUserId,
        resolvedIdMatchesClerkId: databaseUserId === userId,
        databaseUserFoundByResolvedId: Boolean(resolvedUser),
        databaseUserFoundByClerkId: Boolean(clerkUser),
        hasProfile: Boolean(resolvedUser?.profile),
        onboardingCompleted: resolvedUser?.onboardingCompleted ?? false,
        accountActive:
          resolvedUser !== null &&
          !resolvedUser.deletedAt &&
          resolvedUser.accountStatus !== "SUSPENDED" &&
          resolvedUser.accountStatus !== "BANNED",
        profileActive:
          Boolean(resolvedUser?.profile) && !resolvedUser?.profile?.deletedAt,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { diagnosticError: true },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
