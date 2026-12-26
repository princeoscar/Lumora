import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getDatabaseUserId } from "@/lib/auth/get-database-user-id";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { authenticated: false },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        },
      );
    }

    const databaseUserId = await getDatabaseUserId();

    if (!databaseUserId) {
      return NextResponse.json(
        {
          authenticated: true,
          hasDatabaseUserId: false,
          databaseUserFound: false,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: databaseUserId },
      select: {
        accountStatus: true,
        deletedAt: true,
        onboardingCompleted: true,
        profile: {
          select: {
            id: true,
            deletedAt: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        authenticated: true,
        hasDatabaseUserId: true,
        databaseUserFound: Boolean(user),
        hasProfile: Boolean(user?.profile),
        onboardingCompleted: user?.onboardingCompleted ?? false,
        accountActive:
          user !== null &&
          !user.deletedAt &&
          user.accountStatus !== "SUSPENDED" &&
          user.accountStatus !== "BANNED",
        profileActive: Boolean(user?.profile) && !user?.profile?.deletedAt,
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
