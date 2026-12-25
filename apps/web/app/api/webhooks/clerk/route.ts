import { headers } from "next/headers";
import { Webhook } from "svix";
import type { WebhookEvent } from "@clerk/nextjs/server";

import { prisma } from "@/lib/prisma";
import { createUser } from "@/lib/clerk/create-user";

export async function POST(req: Request) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;

  if (!secret) {
    console.error("Missing CLERK_WEBHOOK_SECRET");

    return new Response("Webhook secret is not configured", {
      status: 500,
    });
  }

  const headerPayload = await headers();

  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    console.error("Missing Svix headers");

    return new Response("Missing Svix headers", {
      status: 400,
    });
  }

  const payload = await req.text();
  const webhook = new Webhook(secret);

  let event: WebhookEvent;

  try {
    webhook.verify(payload, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });

    event = JSON.parse(payload) as WebhookEvent;
  } catch (error) {
    console.error("Clerk webhook verification/parsing failed:", error);

    return new Response("Invalid webhook payload or signature", {
      status: 400,
    });
  }

  if (!event || typeof event.type !== "string") {
    console.error("Invalid Clerk webhook event:", event);

    return new Response("Invalid Clerk webhook event", {
      status: 400,
    });
  }

  console.log(`Clerk event received: ${event.type}`);

  try {
    switch (event.type) {
      case "user.created": {
        const { id, external_id, email_addresses, username } = event.data;
        const databaseUserId = external_id ?? id;

        const primaryEmail =
          email_addresses.find(
            (email) => email.id === event.data.primary_email_address_id,
          ) ?? email_addresses[0];

        if (!primaryEmail?.email_address) {
          console.error("Clerk user has no email address:", id);

          return new Response("User email is required", {
            status: 400,
          });
        }

        if (external_id) {
          const existingUser = await prisma.user.findUnique({
            where: { clerkId: databaseUserId },
          });

          if (!existingUser) {
            console.error(
              `Imported Clerk user has no matching Lumora record: ${databaseUserId}`,
            );

            return new Response("Imported user record not found", {
              status: 409,
            });
          }

          await prisma.user.update({
            where: { clerkId: databaseUserId },
            data: {
              email: primaryEmail.email_address,
              username:
                username ?? (external_id ? existingUser.username : null),
              emailVerified: primaryEmail.verification?.status === "verified",
              ...(external_id ? {} : { deletedAt: null }),
            },
          });

          console.log(
            `Imported user linked to existing database record: ${databaseUserId}`,
          );

          break;
        }

        await createUser({
          clerkId: databaseUserId,
          email: primaryEmail.email_address,
          username,
          emailVerified: primaryEmail.verification?.status === "verified",
        });

        console.log(`New user synced to database: ${databaseUserId}`);

        break;
      }

      case "user.updated": {
        const { id, external_id, email_addresses, username } = event.data;
        const databaseUserId = external_id ?? id;

        const primaryEmail =
          email_addresses.find(
            (email) => email.id === event.data.primary_email_address_id,
          ) ?? email_addresses[0];

        if (!primaryEmail?.email_address) {
          console.error("Updated Clerk user has no email address:", id);

          return new Response("User email is required", {
            status: 400,
          });
        }

        const existingUser = await prisma.user.findUnique({
          where: { clerkId: databaseUserId },
        });

        if (!existingUser) {
          if (external_id) {
            console.error(
              `Imported Clerk user has no matching Lumora record: ${databaseUserId}`,
            );

            return new Response("Imported user record not found", {
              status: 409,
            });
          }

          await createUser({
            clerkId: databaseUserId,
            email: primaryEmail.email_address,
            username,
            emailVerified: primaryEmail.verification?.status === "verified",
          });

          console.log(`Missing new user created from update event: ${id}`);

          break;
        }

        await prisma.user.update({
          where: { clerkId: databaseUserId },
          data: {
            email: primaryEmail.email_address,
            username: username ?? (external_id ? existingUser.username : null),
            emailVerified: primaryEmail.verification?.status === "verified",
            ...(external_id ? {} : { deletedAt: null }),
          },
        });

        console.log(`User updated in database: ${databaseUserId}`);

        break;
      }

      case "user.deleted": {
        const { id, external_id } = event.data;
        const databaseUserId = external_id ?? id;

        const existingUser = await prisma.user.findUnique({
          where: { clerkId: databaseUserId },
        });

        if (!existingUser) {
          console.warn(
            `Deleted Clerk user not found in database: ${databaseUserId}`,
          );

          break;
        }

        await prisma.user.update({
          where: { clerkId: databaseUserId },
          data: {
            deletedAt: new Date(),
            accountStatus: "SUSPENDED",
          },
        });

        console.log(`User soft-deleted in database: ${databaseUserId}`);

        break;
      }

      default:
        console.log(`Ignoring Clerk event: ${event.type}`);
    }
  } catch (error) {
    console.error(`Failed to process Clerk event: ${event.type}`, error);

    return new Response("Webhook processing failed", {
      status: 500,
    });
  }

  return Response.json({
    success: true,
  });
}
