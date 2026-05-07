import { z } from "zod";

export const leadInput = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => (v ? v : undefined)),
  business_type: z.string().trim().min(1, "Tell us your business type").max(80),
  requirement: z
    .string()
    .trim()
    .min(10, "Tell us a bit more about what you need")
    .max(2000),
  budget: z.string().trim().min(1, "Pick a budget range").max(40),
});

export type LeadInput = z.infer<typeof leadInput>;

export const inviteInput = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  notify_on_new_lead: z.coerce.boolean().default(true),
});

export type InviteInput = z.infer<typeof inviteInput>;

export const promptInput = z.object({
  value: z.string().trim().min(20, "System prompt is too short").max(8000),
});

export type PromptInput = z.infer<typeof promptInput>;
