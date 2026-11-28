import { z } from "zod"
import { normalizeRsvp } from "@gettinhitched/types"

export const guestSchema = z.object({
  firstName: z.string().trim().min(1, "Enter a first name."),
  lastName: z.string().trim().default(""),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  side: z.enum(["PARTNER_ONE", "PARTNER_TWO", "BOTH"]).default("BOTH"),
  groupId: z.string().optional().nullable(),
  tableId: z.string().optional().nullable(),
  rsvpStatus: z.enum(["PENDING", "ATTENDING", "CONFIRMED", "DECLINED", "MAYBE"]).transform(normalizeRsvp).default("PENDING"),
  dietaryRestriction: z.string().optional(),
  dietaryNotes: z.string().optional(),
  mealChoice: z.string().optional(),
  isChild: z.boolean().default(false),
  notes: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  country: z.string().optional(),
})

export const guestGroupSchema = z.object({
  name: z.string().min(1, "Group name is required"),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
})

export type GuestInput = z.infer<typeof guestSchema>
export type GuestGroupInput = z.infer<typeof guestGroupSchema>
