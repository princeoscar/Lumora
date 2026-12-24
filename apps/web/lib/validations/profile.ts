import { z } from "zod";
import { isAtLeast18, isValidDateOnly } from "@/lib/validations/date-of-birth";

const optionalText = (maxLength: number) =>
  z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    z.string().trim().max(maxLength).optional(),
  );

const dateOfBirthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
  .refine(isValidDateOnly, "Enter a valid date.")
  .refine(isAtLeast18, "You must be at least 18 years old.");

const optionalHeight = z.preprocess((value) => {
  if (value === "" || value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === "string") {
    return Number(value);
  }

  return value;
}, z.number().int().min(100, "Height must be at least 100 cm.").max(250, "Height must be at most 250 cm.").optional());

export const profileUpdateSchema = z.object({
  displayName: optionalText(50),

  firstName: z.string().trim().min(2).max(50),

  lastName: optionalText(50),

  dateOfBirth: dateOfBirthSchema,

  gender: z.enum(["MALE", "FEMALE", "NON_BINARY"]),

  bio: optionalText(500),

  occupation: optionalText(100),

  company: optionalText(100),

  height: optionalHeight,

  profileVisibility: z.enum(["PUBLIC", "PRIVATE", "PREMIUM_ONLY"]),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
