import { db } from "../src/lib/db-client"
import { issueFamilyAccessCode } from "../src/lib/family-access"

async function main() {
  const [partnerOne, partnerTwo] = process.argv.slice(2)
  if (!partnerOne?.trim() || !partnerTwo?.trim() || process.argv.length !== 4) {
    throw new Error('Usage: node --env-file=.env --import tsx scripts/issue-family-code.ts "Partner one" "Partner two"')
  }

  const first = { equals: partnerOne.trim(), mode: "insensitive" as const }
  const second = { equals: partnerTwo.trim(), mode: "insensitive" as const }
  const weddings = await db.wedding.findMany({
    where: { OR: [{ partnerOneName: first, partnerTwoName: second }, { partnerOneName: second, partnerTwoName: first }] },
    select: { id: true, partnerOneName: true, partnerTwoName: true },
    take: 2,
  })
  if (weddings.length !== 1) throw new Error("The partner names must match exactly one wedding.")
  const wedding = weddings[0]

  const issued = await issueFamilyAccessCode(wedding.id)
  if (!issued) throw new Error("This wedding already has an active family code. Revoke it in Settings before issuing another.")
  process.stdout.write(`${wedding.partnerOneName} & ${wedding.partnerTwoName}\n${issued.code}\n`)
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : "Could not issue a family code.")
  process.exitCode = 1
}).finally(() => db.$disconnect())
