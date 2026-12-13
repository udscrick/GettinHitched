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

export type GuestListFilter = "all" | "invite-sent" | "invite-pending" | "rsvp-replied" | "rsvp-pending" | "rsvp-declined"

export function guestMatchesFilter(guest: { inviteSent: boolean; rsvpStatus: string }, filter: string) {
  switch (filter) {
    case "invite-sent": return guest.inviteSent
    case "invite-pending": return !guest.inviteSent
    case "rsvp-replied": return hasRsvpReply(guest.rsvpStatus)
    case "rsvp-pending": return !hasRsvpReply(guest.rsvpStatus)
    case "rsvp-declined": return normalizeRsvp(guest.rsvpStatus) === "DECLINED"
    default: return true
  }
}

export const GUEST_LIST_FILTERS: { value: GuestListFilter; label: string }[] = [
  { value: "all", label: "All guests" },
  { value: "invite-sent", label: "Invite sent" },
  { value: "invite-pending", label: "Invite not sent" },
  { value: "rsvp-replied", label: "RSVP received" },
  { value: "rsvp-pending", label: "Awaiting RSVP" },
  { value: "rsvp-declined", label: "Declined" },
]

export const GUEST_RELATIONSHIPS = [
  { value: "FAMILY", label: "Family" },
  { value: "FRIENDS", label: "Friends" },
] as const
export type GuestRelationship = (typeof GUEST_RELATIONSHIPS)[number]["value"]

export function relationshipLabel(value?: string | null) {
  return GUEST_RELATIONSHIPS.find(option => option.value === value)?.label ?? null
}

export const TRAVEL_MODES = [
  { value: "FLIGHT", label: "Flight" },
  { value: "TRAIN", label: "Train" },
  { value: "CAR", label: "Car" },
  { value: "BUS", label: "Bus" },
  { value: "OTHER", label: "Other" },
] as const

export function travelModeLabel(value?: string | null) {
  return TRAVEL_MODES.find(option => option.value === value)?.label ?? null
}

export type GuestTravelFields = {
  arrivalDate?: string | null; arrivalTime?: string | null; arrivalMode?: string | null; arrivalDetails?: string | null
  departureDate?: string | null; departureTime?: string | null; departureMode?: string | null; departureDetails?: string | null
  needsPickup?: boolean | null
  hotelName?: string | null; roomNumber?: string | null; hotelCheckIn?: string | null; hotelCheckOut?: string | null; roomSharedWith?: string | null
}
export type TravelGuest = GuestTravelFields & {
  id: string; firstName: string; lastName: string; relationship?: string | null
  /** Which event this guest record belongs to (guests are per event). */
  eventId?: string; eventName?: string
}

export type WeddingTravel = {
  role: string
  events: { id: string; name: string }[]
  guests: TravelGuest[]
}

/** "2026-12-20" -> "Sun, 20 Dec 2026". Dates are plain text, so no timezone shift. */
export function formatTravelDate(date?: string | null) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "Date not set"
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
}

/** "14:30" -> "2:30 PM" */
export function formatTravelTime(time?: string | null) {
  const match = /^(\d{2}):(\d{2})$/.exec(time ?? "")
  if (!match) return null
  const hour = Number(match[1])
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? "AM" : "PM"}`
}

export type TravelEntry = {
  guestId: string; eventId: string | null; eventName: string | null; name: string; time: string | null; mode: string | null; details: string | null; needsPickup: boolean
}
export type TravelDay = { date: string; label: string; entries: TravelEntry[] }
export type TravelStay = { guestId: string; eventId: string | null; eventName: string | null; name: string; room: string | null; checkIn: string | null; checkOut: string | null; sharedWith: string | null }
export type TravelHotel = { hotelName: string; stays: TravelStay[] }
export type TravelPlan = {
  arrivals: TravelDay[]
  departures: TravelDay[]
  hotels: TravelHotel[]
  notPlanned: { guestId: string; eventId: string | null; eventName: string | null; name: string }[]
  totals: { guests: number; planned: number; arriving: number; departing: number; pickups: number; staying: number }
}

const guestName = (guest: Pick<TravelGuest, "firstName" | "lastName">) => [guest.firstName, guest.lastName].filter(Boolean).join(" ")
const clean = (value?: string | null) => value?.trim() || null

export function guestHasTravelPlan(guest: GuestTravelFields) {
  return Boolean(clean(guest.arrivalDate) || clean(guest.arrivalTime) || clean(guest.arrivalMode) || clean(guest.arrivalDetails) ||
    clean(guest.departureDate) || clean(guest.departureTime) || clean(guest.departureMode) || clean(guest.departureDetails) ||
    guest.needsPickup || clean(guest.hotelName) || clean(guest.roomNumber) || clean(guest.hotelCheckIn) || clean(guest.hotelCheckOut))
}

function groupByDay(entries: (TravelEntry & { date: string })[]): TravelDay[] {
  const days = new Map<string, TravelEntry[]>()
  for (const { date, ...entry } of entries) days.set(date, [...(days.get(date) ?? []), entry])
  return Array.from(days.entries())
    // Dated days in calendar order; guests with no date go last.
    .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)))
    .map(([date, list]) => ({
      date,
      label: formatTravelDate(date || null),
      entries: list.slice().sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99") || a.name.localeCompare(b.name)),
    }))
}

/** One shared view of everyone's travel, grouped for the Travel plans screen on web and mobile. */
export function buildTravelPlan(guests: TravelGuest[]): TravelPlan {
  const arrivals: (TravelEntry & { date: string })[] = []
  const departures: (TravelEntry & { date: string })[] = []
  const hotels = new Map<string, TravelStay[]>()
  const notPlanned: TravelPlan["notPlanned"] = []
  let planned = 0, pickups = 0, staying = 0

  for (const guest of guests) {
    const name = guestName(guest)
    const where = { eventId: guest.eventId ?? null, eventName: guest.eventName ?? null }
    if (!guestHasTravelPlan(guest)) { notPlanned.push({ guestId: guest.id, ...where, name }); continue }
    planned++
    if (guest.needsPickup) pickups++
    const needsPickup = Boolean(guest.needsPickup)
    if (clean(guest.arrivalDate) || clean(guest.arrivalTime) || clean(guest.arrivalMode) || clean(guest.arrivalDetails)) {
      arrivals.push({ guestId: guest.id, ...where, name, date: clean(guest.arrivalDate) ?? "", time: clean(guest.arrivalTime), mode: clean(guest.arrivalMode), details: clean(guest.arrivalDetails), needsPickup })
    }
    if (clean(guest.departureDate) || clean(guest.departureTime) || clean(guest.departureMode) || clean(guest.departureDetails)) {
      departures.push({ guestId: guest.id, ...where, name, date: clean(guest.departureDate) ?? "", time: clean(guest.departureTime), mode: clean(guest.departureMode), details: clean(guest.departureDetails), needsPickup: false })
    }
    if (clean(guest.hotelName) || clean(guest.roomNumber) || clean(guest.hotelCheckIn) || clean(guest.hotelCheckOut)) {
      staying++
      const hotel = clean(guest.hotelName) ?? "Hotel not set"
      hotels.set(hotel, [...(hotels.get(hotel) ?? []), {
        guestId: guest.id, ...where, name, room: clean(guest.roomNumber), checkIn: clean(guest.hotelCheckIn), checkOut: clean(guest.hotelCheckOut), sharedWith: clean(guest.roomSharedWith),
      }])
    }
  }

  return {
    arrivals: groupByDay(arrivals),
    departures: groupByDay(departures),
    hotels: Array.from(hotels.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([hotelName, stays]) => ({
      hotelName,
      stays: stays.slice().sort((a, b) => (a.room ?? "zzz").localeCompare(b.room ?? "zzz", undefined, { numeric: true }) || a.name.localeCompare(b.name)),
    })),
    notPlanned: notPlanned.sort((a, b) => a.name.localeCompare(b.name)),
    totals: { guests: guests.length, planned, arriving: arrivals.length, departing: departures.length, pickups, staying },
  }
}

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

export const EVENT_TYPES = [
  { value: "ROKA", label: "Roka" },
  { value: "ENGAGEMENT", label: "Engagement" },
  { value: "MEHENDI", label: "Mehendi" },
  { value: "HALDI", label: "Haldi" },
  { value: "SANGEET", label: "Sangeet" },
  { value: "TILAK", label: "Tilak / Sagan" },
  { value: "BARAAT", label: "Baraat" },
  { value: "WEDDING_CEREMONY", label: "Wedding Ceremony" },
  { value: "RECEPTION", label: "Reception" },
  { value: "GRIHA_PRAVESH", label: "Griha Pravesh" },
  { value: "CUSTOM", label: "Custom / Other" },
] as const

export type EventDetails = {
  id: string
  name: string
  type: string
  date: string | null
  startTime: string | null
  endTime: string | null
  location: string | null
  description: string | null
}

export type EventOverviewResponse = { overview: EventOverview; details: EventDetails }

export function eventFormValues(event?: EventDetails | null) {
  return {
    name: event?.name ?? "",
    type: event?.type ?? "CUSTOM",
    date: event?.date?.slice(0, 10) ?? "",
    startTime: event?.startTime ?? "",
    endTime: event?.endTime ?? "",
    location: event?.location ?? "",
    description: event?.description ?? "",
  }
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

const MAX_BULK_PLUS_ONES = 10
// Trailing "+ 1", "+1", "(+1)" or "(1)" means this many extra guests travelling with the named guest.
const BULK_PLUS_ONES = /^(.*?)\s*(?:\+\s*(\d{1,2})|\(\s*\+?\s*(\d{1,2})\s*\))$/

function splitGuestName(name: string) {
  const [firstName, ...lastName] = name.split(/\s+/)
  return { firstName, lastName: lastName.join(" ") }
}

export function parseBulkGuestNames(text: string) {
  return text.split(/\r\n|[\n\r\u2028\u2029]/).flatMap(line => {
    const name = line.trim()
    if (!name) return []
    const match = BULK_PLUS_ONES.exec(name)
    const base = match?.[1].trim()
    const extra = match ? Number(match[2] ?? match[3]) : 0
    // "+ 1" on its own, or a huge number, is not a plus-one: keep the line as typed.
    if (!base || extra < 1 || extra > MAX_BULK_PLUS_ONES) return [splitGuestName(name)]
    const main = splitGuestName(base)
    return [
      main,
      ...Array.from({ length: extra }, (_, index) => ({
        firstName: main.firstName,
        lastName: [main.lastName, `+ ${index + 1}`].filter(Boolean).join(" "),
      })),
    ]
  })
}

export const EXPENSE_FAMILIES = ["PARTNER_ONE", "PARTNER_TWO"] as const
export type ExpenseFamily = (typeof EXPENSE_FAMILIES)[number]
export type ExpenseFamilyFields = { payingFamily: ExpenseFamily | null; splitBetweenFamilies: boolean }
export type ExpenseFamilyLabels = Record<ExpenseFamily, string>

export function expenseFamilyLabels(partnerOne?: string, partnerTwo?: string): ExpenseFamilyLabels {
  return {
    PARTNER_ONE: partnerOne ? `${partnerOne}’s family` : "Partner 1’s family",
    PARTNER_TWO: partnerTwo ? `${partnerTwo}’s family` : "Partner 2’s family",
  }
}

export function expenseFamilySummary(expense: ExpenseFamilyFields, families: ExpenseFamilyLabels) {
  const payer = expense.payingFamily ? families[expense.payingFamily] : null
  if (expense.splitBetweenFamilies) return [payer, "Split 50/50"].filter(Boolean).join(" · ")
  return payer ? `${payer} · Not split` : null
}

export type WeddingExpense = ExpenseFamilyFields & {
  id: string
  eventId: string
  eventName: string
  title: string
  amount: string
  currency: string
  paidBy: string | null
  paymentStatus: string
  category: string | null
  date: string
}

export type WeddingExpenses = {
  currency: string
  role: string
  families: ExpenseFamilyLabels
  events: { id: string; name: string }[]
  expenses: WeddingExpense[]
}

export function expensePayerName(value: string | null) {
  return value?.trim().replace(/\s+/g, " ") || null
}

export function paidTotalsByPerson(expenses: WeddingExpense[]) {
  const groups = new Map<string | null, { payer: string | null; expenses: WeddingExpense[] }>()

  for (const expense of expenses) {
    if (!hasRecordedPayment(expense.paymentStatus)) continue
    const payer = expensePayerName(expense.paidBy)
    const key = payer?.toLowerCase() ?? null
    const group = groups.get(key)
    if (group) group.expenses.push(expense)
    else groups.set(key, { payer, expenses: [expense] })
  }

  return Array.from(groups.values(), group => ({
    payer: group.payer,
    totals: expenseTotalsByCurrency(group.expenses),
  })).sort((left, right) => {
    if (!left.payer) return right.payer ? 1 : 0
    if (!right.payer) return -1
    return left.payer.localeCompare(right.payer)
  })
}

export function searchWeddingExpenses(expenses: WeddingExpense[], search: string) {
  const term = search.trim().toLowerCase()
  if (!term) return expenses
  return expenses.filter(expense =>
    [expense.title, expense.eventName, expensePayerName(expense.paidBy), expense.category].some(value => value?.toLowerCase().includes(term))
  )
}

export function filterExpensesByEvents(expenses: WeddingExpense[], eventIds: string[]) {
  if (!eventIds.length) return expenses
  const selected = new Set(eventIds)
  return expenses.filter(expense => selected.has(expense.eventId))
}

export function expenseEventFilterLabel(count: number) {
  return count === 0 ? "All events" : `${count} event${count === 1 ? "" : "s"} selected`
}

export function expenseTotalsByFamily(expenses: WeddingExpense[]) {
  const paid = { PARTNER_ONE: new Map<string, number>(), PARTNER_TWO: new Map<string, number>() }
  const shares = { PARTNER_ONE: new Map<string, number>(), PARTNER_TWO: new Map<string, number>() }
  const unassigned = new Map<string, number>()
  const add = (totals: Map<string, number>, currency: string, cents: number) => {
    totals.set(currency, (totals.get(currency) ?? 0) + cents)
  }

  for (const expense of expenses) {
    const { currency, payingFamily, splitBetweenFamilies, paymentStatus } = expense
    const cents = Math.round((Number.parseFloat(expense.amount) || 0) * 100)
    if (payingFamily && hasRecordedPayment(paymentStatus)) add(paid[payingFamily], currency, cents)

    if (splitBetweenFamilies) {
      // When an amount cannot be divided evenly, the paying family keeps the extra cent.
      const half = Math.floor(cents / 2)
      const one = payingFamily === "PARTNER_TWO" ? half : cents - half
      add(shares.PARTNER_ONE, currency, one)
      add(shares.PARTNER_TWO, currency, cents - one)
    } else {
      add(payingFamily ? shares[payingFamily] : unassigned, currency, cents)
    }
  }

  const amounts = (totals: Map<string, number>) => Array.from(totals, ([currency, cents]) => ({ currency, amount: cents / 100 }))
  return {
    families: EXPENSE_FAMILIES.map(family => ({ family, paid: amounts(paid[family]), share: amounts(shares[family]) })),
    unassigned: amounts(unassigned),
  }
}

export const EXPENSE_PAYMENT_LABELS: Record<string, string> = {
  PENDING: "Payment pending",
  ADVANCE_GIVEN: "Advance paid",
  PAID: "Paid",
}
