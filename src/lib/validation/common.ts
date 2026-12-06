import { z } from "zod";

/**
 * Reusable Zod primitives. Feature schemas (inquiries, quotations…) live in
 * their feature folder and compose these. The same schema validates on the
 * client (React Hook Form) and again on the server (Server Action / Route
 * Handler) — never trust client validation alone.
 */
export const trimmedString = (max = 500) => z.string().trim().max(max);

export const requiredText = (label: string, max = 500) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} is too long`);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .pipe(z.email("Enter a valid email address"));

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number");

export const optionalUrlSchema = z
  .union([z.literal(""), z.url("Enter a valid URL")])
  .optional();
