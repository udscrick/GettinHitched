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

export function parseBulkGuestNames(text: string) {
  return text.split(/\r\n|[\n\r\u2028\u2029]/).flatMap(line => {
    const name = line.trim()
    if (!name) return []
    const [firstName, ...lastName] = name.split(/\s+/)
    return [{ firstName, lastName: lastName.join(" ") }]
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
