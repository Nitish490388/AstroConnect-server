import z from "zod";

export const registerSchema = z.object({
  // name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().regex(/^[0-9]{10}$/).optional(),
  password: z.string().min(6),
  role: z.enum(["USER","ASTROLOGER","ADMIN"]).default("USER")
}).refine((data) => data.email || data.phone, {
  message: "Either email or phone is required",
  path: ["email"]
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});