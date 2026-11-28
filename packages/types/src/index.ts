// Shared types across web and mobile

export type MemberRole = "OWNER" | "ADMIN" | "EDITOR" | "VIEWER"

export type RSVPStatus = "PENDING" | "ATTENDING" | "DECLINED" | "MAYBE"

export type GuestSide = "PARTNER_ONE" | "PARTNER_TWO" | "BOTH"

export type VendorType =
  | "PHOTOGRAPHER"
  | "VIDEOGRAPHER"
  | "CATERER"
  | "FLORIST"
  | "DJ"
  | "BAND"
  | "OFFICIANT"
  | "HAIR_MAKEUP"
  | "CAKE_BAKER"
  | "TRANSPORTATION"
  | "PLANNER"
  | "VENUE_COORDINATOR"
  | "STATIONER"
  | "JEWELER"
  | "DRESS_DESIGNER"
  | "SUIT_TAILOR"
  | "PHOTO_BOOTH"
  | "LIGHTING"
  | "RENTALS"
  | "TRAVEL_AGENT"
  | "OTHER"

export type VendorStatus =
  | "RESEARCHING"
  | "CONTACTED"
  | "MEETING_SCHEDULED"
  | "QUOTE_RECEIVED"
  | "BOOKED"
  | "CONTRACT_SIGNED"
  | "COMPLETED"
  | "CANCELLED"

export type PaymentStatus = "UNPAID" | "PARTIAL" | "PAID" | "OVERDUE" | "REFUNDED"

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT"

export type PartyRole =
  | "MAID_OF_HONOR"
  | "BEST_MAN"
  | "BRIDESMAID"
  | "GROOMSMAN"
  | "FLOWER_GIRL"
  | "RING_BEARER"
  | "JUNIOR_BRIDESMAID"
  | "JUNIOR_GROOMSMAN"
  | "OFFICIANT"
  | "READER"
  | "USHER"
  | "OTHER"

export interface WeddingBasic {
  id: string
  slug: string
  partnerOneName: string
  partnerTwoName: string
  weddingDate: string | null
  coverPhotoUrl: string | null
}

export interface GuestBasic {
  id: string
  firstName: string
  lastName: string
  rsvpStatus: RSVPStatus
  side: GuestSide
}

export const RSVP_OPTIONS = [
  { value: "ATTENDING", label: "Attending" },
  { value: "DECLINED", label: "Declined" },
  { value: "MAYBE", label: "Maybe" },
  { value: "PENDING", label: "Awaiting reply" },
] as const

export function normalizeRsvp(status: string) {
  return status === "CONFIRMED" ? "ATTENDING" : status
}

export function hasRsvpReply(status: string) {
  return RSVP_OPTIONS.some(option => option.value !== "PENDING" && option.value === normalizeRsvp(status))
}

export function rsvpLabel(status: string) {
  return RSVP_OPTIONS.find(option => option.value === normalizeRsvp(status))?.label ?? "Awaiting reply"
}

export type GuestListFilter = "all" | "invite-sent" | "invite-pending" | "rsvp-replied" | "rsvp-pending"

export function guestMatchesFilter(guest: { inviteSent: boolean; rsvpStatus: string }, filter: string) {
  switch (filter) {
    case "invite-sent": return guest.inviteSent
    case "invite-pending": return !guest.inviteSent
    case "rsvp-replied": return hasRsvpReply(guest.rsvpStatus)
    case "rsvp-pending": return !hasRsvpReply(guest.rsvpStatus)
    default: return true
  }
}

export const GUEST_LIST_FILTERS: { value: GuestListFilter; label: string }[] = [
  { value: "all", label: "All guests" },
  { value: "invite-sent", label: "Invite sent" },
  { value: "invite-pending", label: "Invite not sent" },
  { value: "rsvp-replied", label: "RSVP received" },
  { value: "rsvp-pending", label: "Awaiting RSVP" },
]

export function normalizeExpenseAmount(amount: string) {
  const text = amount.trim()
  const normalized = /^(?:\d+|\d{1,3}(?:,\d{2,3})*,\d{3})(?:\.\d{1,2})?$/.test(text)
    ? text.replace(/,/g, "")
    : /^\.\d{1,2}$/.test(text) ? `0${text}` : ""
  return Number.isFinite(Number(normalized)) && Number(normalized) > 0 ? normalized : null
}

export function expenseTotalsByCurrency(expenses: { amount: string; currency: string }[]) {
  const totals = new Map<string, number>()
  for (const { currency, amount } of expenses) {
    totals.set(currency, (totals.get(currency) ?? 0) + (Number.parseFloat(amount) || 0))
  }
  return Array.from(totals, ([currency, amount]) => ({ currency, amount }))
}

export type EventOverview = {
  name: string
  guestCount: number
  invitedCount: number
  repliedCount: number
  expenseCount: number
  vendorCount: number
  taskCount: number
  venueCount: number
}

export type AccessCodeSummary = { id: string; name: string }
export type AccessCodesList = { codes: AccessCodeSummary[]; familyCode: AccessCodeSummary | null }
export type NewAccessCode = AccessCodeSummary & { code: string }
export type WeddingActivityItem = {
  id: string
  actorName: string
  action: string
  resource: string
  target: string | null
  fields: string[]
  createdAt: string
}

export function activityResourceLabel(resource: string) {
  return resource.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase()
}

export function normalizeFamilyPhone(value: string) {
  const input = value.trim()
  if (!/^\+?[\d\s().-]+$/.test(input)) return null
  const digits = input.replace(/\D/g, "")
  if (input.startsWith("+")) return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null
  if (/^91[1-9]\d{9}$/.test(digits)) return `+${digits}`
  return /^0?[1-9]\d{9}$/.test(digits) ? `+91${digits.slice(-10)}` : null
}

export function hasRecordedPayment(status: string) {
  return status === "PAID" || status === "ADVANCE_GIVEN"
}
