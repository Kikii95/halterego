import { z } from "zod";
import { CONSENT_PURPOSES } from "@/core/constants";

export const consentInputSchema = z.object({
  purpose: z.enum(CONSENT_PURPOSES),
  granted: z.boolean(),
});

export type ConsentInputData = z.infer<typeof consentInputSchema>;

// Onboarding : consentement de plusieurs finalites en une fois.
export const consentBatchSchema = z.object({
  store_health_data: z.boolean(),
  analytics: z.boolean(),
  push_reminders: z.boolean(),
  claude_connector: z.boolean(),
});

export type ConsentBatch = z.infer<typeof consentBatchSchema>;
