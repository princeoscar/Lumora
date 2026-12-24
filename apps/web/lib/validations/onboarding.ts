import { z } from "zod";
import { isAtLeast18, isValidDateOnly } from "@/lib/validations/date-of-birth";

const dateOfBirthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date of birth")
  .refine(isValidDateOnly, "Enter a valid date of birth")
  .refine(isAtLeast18, "You must be at least 18 years old");

export const onboardingSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "First name must be at least 2 characters")
    .max(50, "First name must be 50 characters or fewer"),

  lastName: z
    .string()
    .trim()
    .max(50, "Last name must be 50 characters or fewer")
    .optional()
    .or(z.literal("")),

  dateOfBirth: dateOfBirthSchema,

  gender: z.enum(["MALE", "FEMALE", "NON_BINARY"]),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
