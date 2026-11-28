import { db as client } from "@/lib/db-client"
import { getCodeAuditActor } from "@/lib/auth"

const operations: Record<string, string> = {
  create: "Added",
  createMany: "Added",
  update: "Updated",
  updateMany: "Updated",
  upsert: "Saved",
  delete: "Removed",
  deleteMany: "Removed",
}

const internalModels = new Set(["User", "Account", "Session", "VerificationToken", "ExpenseActivity", "WeddingActivity"])

export const db = client.$extends({
  name: "access-code-activity",
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const action = operations[operation]
        if (!action || internalModels.has(model)) return query(args)

        const actor = await getCodeAuditActor()
        if (!actor) return query(args)

        const input = args as { data?: Record<string, unknown>; where?: { id?: unknown }; update?: Record<string, unknown> }
        const data = input.data && !Array.isArray(input.data) ? input.data : input.update ?? {}
        const delegateName = model[0].toLowerCase() + model.slice(1)

        return client.$transaction(async tx => {
          // Run the original model operation and its audit record in the same transaction.
          const delegates = tx as unknown as Record<string, Record<string, (args: unknown) => Promise<Record<string, unknown>>>>
          const result = await delegates[delegateName][operation](args)
          if (result?.count === 0 && (operation === "createMany" || operation === "updateMany" || operation === "deleteMany")) return result

          const name = [result?.firstName ?? data.firstName, result?.lastName ?? data.lastName]
            .filter(value => typeof value === "string").join(" ").trim()
          const target = [result?.title, result?.name, name || undefined, data.title, data.name, result?.id, input.where?.id]
            .find(value => typeof value === "string" && value.trim().length > 0)
          const fields = Object.keys(data).filter(field =>
            data[field] !== undefined && !/hash|token|secret|password|(^id$|Id$)|^updatedAt$|^rsvpRespondedAt$/.test(field)
          )
          await tx.weddingActivity.create({
            data: {
              weddingId: actor.weddingId,
              actorId: actor.id,
              actorName: actor.name,
              action,
              resource: model,
              target: typeof target === "string" ? target.slice(0, 160) : undefined,
              fields,
            },
          })
          return result
        })
      },
    },
  },
})
