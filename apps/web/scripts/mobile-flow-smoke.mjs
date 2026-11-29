import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"

const configured = process.env.SMOKE_BASE_URL
assert(configured, "Set SMOKE_BASE_URL to a local instance using a disposable database.")
const base = new URL(configured)
assert(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname), "Use a local test instance.")

async function request(path, { token, method = "GET", data, status = 200 } = {}) {
  const response = await fetch(new URL(path, base), {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(data ? { "Content-Type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  })
  assert.equal(response.status, status, `${method} ${path} returned ${response.status}`)
  return response.json()
}

const email = `smoke-${randomUUID()}@example.test`
const { token: owner } = await request("/api/mobile/auth/register", {
  method: "POST",
  data: { email, password: randomUUID(), name: "Test Owner" },
})
await request("/api/wedding", {
  method: "POST", token: owner, data: { partnerOneName: `Smoke ${email.slice(6, 14)}`, partnerTwoName: "Wedding" },
})
const { event } = await request("/api/events", { method: "POST", token: owner, data: { name: "Wedding Ceremony" } })
const { event: other } = await request("/api/events", { method: "POST", token: owner, data: { name: "Reception" } })
const family = await request("/api/settings/access-codes", {
  method: "POST", token: owner, data: { kind: "family" }, status: 201,
})
assert.equal((await request("/api/settings/access-codes", { token: owner })).familyCode.id, family.id)
await request("/api/settings/access-codes", { method: "POST", token: owner, data: { kind: "family" }, status: 409 })
const phone = "9876543211"
const familyLogin = data => request("/api/mobile/auth/login", { method: "POST", data })
await request("/api/mobile/auth/login", { method: "POST", data: { phone }, status: 401 })
assert.deepEqual(await familyLogin({ phone, code: family.code }), { needsName: true })
const firstSignIn = await familyLogin({ phone, code: family.code, name: "Meena Rao" })
const firstProfile = await request("/api/mobile/auth/me", { token: firstSignIn.token })
assert.equal(firstProfile.user.name, "Meena Rao")
assert.equal(firstProfile.role, "EDITOR")
assert.equal(firstProfile.wedding.id, firstProfile.events[0].weddingId)

const csrf = await fetch(new URL("/api/auth/csrf", base))
assert.equal(csrf.status, 200)
const { csrfToken } = await csrf.json()
const csrfCookies = csrf.headers.getSetCookie()
assert.equal(csrfCookies.filter(cookie => cookie.startsWith("authjs.csrf-token=")).length, 1)
const browserSignIn = await fetch(new URL("/api/auth/callback/family-code", base), {
  method: "POST",
  headers: {
    Cookie: csrfCookies.map(cookie => cookie.split(";")[0]).join("; "),
    "Content-Type": "application/x-www-form-urlencoded",
    "X-Auth-Return-Redirect": "1",
  },
  body: new URLSearchParams({ phone, code: family.code, csrfToken, callbackUrl: "/events" }),
})
assert.equal(browserSignIn.status, 200)
assert.equal(new URL((await browserSignIn.json()).url, base).pathname, "/events")
const sessionCookie = browserSignIn.headers.getSetCookie().find(cookie => cookie.startsWith("authjs.session-token="))
assert(sessionCookie)
const remembered = await fetch(new URL("/sign-in", base), {
  headers: { Cookie: sessionCookie.split(";")[0] },
  redirect: "manual",
})
assert.equal(remembered.status, 307)
assert.equal(new URL(remembered.headers.get("location"), base).pathname, "/events")

const returning = await familyLogin({ phone: "+91 98765-43211", code: family.code, name: "Different name" })
assert.equal((await request("/api/mobile/auth/me", { token: returning.token })).user.id, firstProfile.user.id)
const { guest: familyGuest } = await request(`/api/events/${other.id}/guests`, {
  method: "POST", token: returning.token, data: { firstName: "Family guest" },
})
assert.equal(familyGuest.firstName, "Family guest")
assert((await request("/api/activity", { token: owner })).activity.some(item => item.actorName === "Meena Rao" && item.target === "Family guest"))

await request(`/api/settings/access-codes?id=${family.id}&kind=family`, { method: "DELETE", token: owner })
await request("/api/mobile/auth/me", { token: returning.token, status: 401 })
await request("/api/mobile/auth/login", { method: "POST", data: { phone, code: family.code }, status: 401 })
const bulkGuestPath = `/api/events/${other.id}/guests/bulk`
const rotated = await request("/api/settings/access-codes", { method: "POST", token: owner, data: { kind: "family" }, status: 201 })
assert.notEqual(rotated.code, family.code)
const rotatedLogin = await familyLogin({ phone, code: rotated.code })
assert.equal((await request("/api/mobile/auth/me", { token: rotatedLogin.token })).user.id, firstProfile.user.id)
await request("/api/mobile/auth/me", { token: firstSignIn.token, status: 401 })

const imported = await request(bulkGuestPath, {
  method: "POST", token: rotatedLogin.token, data: { names: "  Anil Kapoor\r\n\r\n  Leela \n Mira Devi Rao " },
})
assert.equal(imported.created, 3)
const bulkList = await request(`/api/events/${other.id}/guests`, { token: rotatedLogin.token })
assert(bulkList.guests.some(item => item.firstName === "Leela" && item.lastName === ""))
assert(bulkList.guests.some(item => item.firstName === "Mira" && item.lastName === "Devi Rao"))
await request(bulkGuestPath, { method: "POST", token: rotatedLogin.token, data: { names: " \n " }, status: 400 })
const bulkActivity = await request("/api/activity", { token: owner })
assert(bulkActivity.activity.some(item => item.actorName === "Meena Rao" && item.action === "Added" && item.target === "Anil Kapoor"))
assert(bulkActivity.activity.some(item => item.actorName === "Meena Rao" && item.action === "Added" && item.target === "Leela"))

const code = await request("/api/settings/access-codes", { method: "POST", token: owner, data: { name: "Asha Rao" }, status: 201 })
assert.match(code.code, /^[A-Z2-9]{4}(?:-[A-Z2-9]{4}){2}$/)
const listed = await request("/api/settings/access-codes", { token: owner })
assert.deepEqual(listed.codes, [{ id: code.id, name: code.name }])

await request("/api/mobile/auth/login", { method: "POST", data: { name: "Someone else", code: code.code }, status: 401 })
const { token: editor } = await request("/api/mobile/auth/login", {
  method: "POST", data: { name: "  asha  rao ", code: code.code.toLowerCase().replaceAll("-", "") },
})
const session = await request("/api/mobile/auth/me", { token: editor })
assert.equal(session.user.name, "Asha Rao")
assert.equal(session.role, "EDITOR")
assert(session.events.some(item => item.id === event.id))
await request("/api/settings/access-codes", { token: editor, status: 403 })
await request(`/api/events?id=${event.id}`, { method: "DELETE", token: editor, status: 403 })

const guestPath = `/api/events/${event.id}/guests`
const budgetPath = `/api/events/${event.id}/budget`
const overviewPath = `/api/events/${event.id}/overview`
await request(budgetPath, { method: "POST", token: editor, data: { title: "Empty amount" }, status: 400 })
const { expense } = await request(budgetPath, { method: "POST", token: editor, data: { title: "Venue deposit", amount: "1,234.50" } })
assert.equal(expense.amount, "1234.50")
assert.equal(expense.currency, "INR")
assert.equal(expense.payingFamily, null)
assert.equal(expense.splitBetweenFamilies, false)
await request(budgetPath, { method: "PUT", token: editor, data: { id: expense.id, payingFamily: "ANOTHER_FAMILY" }, status: 400 })
const { expense: edited } = await request(budgetPath, {
  method: "PUT", token: editor, data: { id: expense.id, paymentStatus: "PAID", payingFamily: "PARTNER_ONE", splitBetweenFamilies: true },
})
assert.equal(edited.paymentStatus, "PAID")
assert.equal(edited.payingFamily, "PARTNER_ONE")
assert.equal(edited.splitBetweenFamilies, true)

await request(`/api/events/${other.id}/budget`, {
  method: "POST", token: editor, data: { title: "Reception music", amount: "25", currency: "USD", paymentStatus: "ADVANCE_GIVEN", paidBy: "Asha Rao", payingFamily: "PARTNER_TWO", splitBetweenFamilies: false },
})
const master = await request("/api/expenses", { token: editor })
assert.deepEqual(master.expenses.map(item => item.eventName).sort(), ["Reception", "Wedding Ceremony"])
assert(master.expenses.some(item => item.currency === "USD" && item.paidBy === "Asha Rao" && item.paymentStatus === "ADVANCE_GIVEN" && item.payingFamily === "PARTNER_TWO" && !item.splitBetweenFamilies))
assert(master.expenses.some(item => item.id === expense.id && item.payingFamily === "PARTNER_ONE" && item.splitBetweenFamilies))
assert.match(master.families.PARTNER_TWO, /Wedding.*family/)

const { guest } = await request(guestPath, { method: "POST", token: editor, data: { firstName: "Bela" } })
assert.equal(guest.inviteSent, false)
assert.equal(guest.rsvpStatus, "PENDING")
await request(`/api/events/${other.id}/guests`, { method: "PUT", token: editor, data: { id: guest.id, rsvpStatus: "ATTENDING" }, status: 400 })
const { guest: invited } = await request(guestPath, { method: "PUT", token: editor, data: { id: guest.id, inviteSent: true } })
assert.equal(invited.inviteSource, "manual")
const { guest: replied } = await request(guestPath, { method: "PUT", token: editor, data: { id: guest.id, rsvpStatus: "ATTENDING" } })
assert.equal(replied.rsvpStatus, "ATTENDING")

const { guest: batchGuest } = await request(guestPath, { method: "POST", token: editor, data: { firstName: "Neel" } })
const { batch } = await request("/api/invitations", { method: "POST", token: editor, data: { eventId: event.id, name: "Ceremony invites" } })
await request(`/api/invitations/${batch.id}/guests`, { method: "POST", token: editor, data: { guestIds: [batchGuest.id] } })
await request(`/api/invitations/${batch.id}/send`, { method: "POST", token: editor })

const { overview } = await request(overviewPath, { token: editor })
assert.equal(overview.expenseCount, 1)
assert.equal(overview.guestCount, 2)
assert.equal(overview.invitedCount, 2)
assert.equal(overview.repliedCount, 1)
const { guests } = await request(guestPath, { token: editor })
assert.equal(guests.find(item => item.id === batchGuest.id)?.inviteSource, "batch")

const eventChanges = { name: "Evening ceremony", date: "2027-02-20", location: "Main hall", startTime: "18:00", endTime: "20:30", description: "Arrive early", type: "WEDDING_CEREMONY" }
await request("/api/events", { method: "PATCH", token: rotatedLogin.token, data: { id: event.id, ...eventChanges } })
const changedEvent = await request(overviewPath, { token: rotatedLogin.token })
assert.equal(changedEvent.overview.name, eventChanges.name)
assert.equal(changedEvent.overview.guestCount, overview.guestCount)
assert.deepEqual(changedEvent.details, { id: event.id, ...eventChanges, date: `${eventChanges.date}T00:00:00.000Z` })

await request(`${guestPath}?id=${guest.id}`, { method: "DELETE", token: editor })
const { activity } = await request("/api/activity", { token: owner })
assert(activity.every(item => ["Asha Rao", "Meena Rao"].includes(item.actorName)))
assert(activity.some(item => item.action === "Updated" && item.resource === "Event" && item.target === eventChanges.name && item.actorName === "Meena Rao"))
assert(activity.some(item => item.action === "Updated" && item.resource === "Expense" && item.target === expense.title && item.fields.includes("payingFamily") && item.fields.includes("splitBetweenFamilies")))
for (const [action, resource, target] of [
  ["Added", "Expense", "Venue deposit"],
  ["Updated", "Expense", "Venue deposit"],
  ["Added", "Guest", "Bela"],
  ["Updated", "Guest", "Bela"],
  ["Removed", "Guest", "Bela"],
  ["Updated", "InvitationBatch", "Ceremony invites"],
]) {
  assert(activity.some(item => item.action === action && item.resource === resource && item.target === target), `Missing activity for ${action} ${target}`)
}
assert(!activity.some(item => item.target === "Empty amount"))

await request(`/api/settings/access-codes?id=${code.id}`, { method: "DELETE", token: owner })
await request("/api/mobile/auth/me", { token: editor, status: 401 })
await request("/api/mobile/auth/login", { method: "POST", data: { name: code.name, code: code.code }, status: 401 })
assert.deepEqual((await request("/api/settings/access-codes", { token: owner })).codes, [])
console.log("Passed phone enrollment, returning family sign-in, personal access-code, event editing, expense, guest, invitation, RSVP, activity, and revocation checks.")
