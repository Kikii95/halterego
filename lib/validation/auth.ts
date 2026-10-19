import { z } from "zod";
import { ACCOUNT } from "@/core/constants";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const firstLoginSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(ACCOUNT.PASSWORD_MIN_LEN, `${ACCOUNT.PASSWORD_MIN_LEN} caractères minimum`)
    .max(ACCOUNT.PASSWORD_MAX_LEN, "Mot de passe trop long"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type FirstLoginInput = z.infer<typeof firstLoginSchema>;
