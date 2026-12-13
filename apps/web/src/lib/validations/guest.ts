import { z } from "zod"
import { GUEST_RELATIONSHIPS, TRAVEL_MODES, normalizeRsvp } from "@gettinhitched/types"

// Travel and hotel text: blank clears the field (null); leaving it out of an update keeps what is stored.
const optionalText = (max = 200) => z.string().trim().max(max, `Keep this under ${max} characters.`).nullish()
  .transform(value => (value === undefined ? undefined : value || null))
const optionalDate = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.").or(z.literal("")).nullish()
  .transform(value => (value === undefined ? undefined : value || null))
const optionalTime = z.string().trim().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a valid time.").or(z.literal("")).nullish()
  .transform(value => (value === undefined ? undefined : value || null))
const optionalMode = z.enum(TRAVEL_MODES.map(mode => mode.value) as [string, ...string[]]).or(z.literal("")).nullish()
  .transform(value => (value === undefined ? undefined : value || null))
const optionalRelationship = z.enum(GUEST_RELATIONSHIPS.map(option => option.value) as [string, ...string[]]).or(z.literal("")).nullish()
  .transform(value => (value === undefined ? undefined : value || null))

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
  relationship: optionalRelationship,
  arrivalDate: optionalDate,
  arrivalTime: optionalTime,
  arrivalMode: optionalMode,
  arrivalDetails: optionalText(),
  departureDate: optionalDate,
  departureTime: optionalTime,
  departureMode: optionalMode,
  departureDetails: optionalText(),
  needsPickup: z.boolean().default(false),
  hotelName: optionalText(),
  roomNumber: optionalText(40),
  hotelCheckIn: optionalDate,
  hotelCheckOut: optionalDate,
  roomSharedWith: optionalText(),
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
