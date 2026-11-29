import { z } from "zod"
import { EXPENSE_FAMILIES, normalizeExpenseAmount } from "@gettinhitched/types"

export const expenseSchema = z.object({
  title: z.string().trim().min(1, "Enter an expense name."),
  description: z.string().optional(),
  categoryId: z.string().optional().nullable(),
  vendorId: z.string().optional().nullable(),
  vendorName: z.string().optional(),
  amount: z.string().transform((value, context) => {
    const amount = normalizeExpenseAmount(value)
    if (amount) return amount
    context.addIssue({ code: z.ZodIssueCode.custom, message: "Enter an amount greater than 0." })
    return z.NEVER
  }),
  currency: z.string().regex(/^[A-Z]{3}$/, "Choose a currency.").optional(),
  expenseDate: z.string().refine(value => !value || /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value) && Number.isFinite(Date.parse(value)), "Enter a valid date.").nullable().optional(),
  paymentStatus: z.enum(["PENDING", "ADVANCE_GIVEN", "PAID"]).default("PENDING"),
  paidBy: z.string().optional(),
  payingFamily: z.enum(EXPENSE_FAMILIES).nullable().optional(),
  splitBetweenFamilies: z.boolean().optional(),
  notes: z.string().optional(),
})

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  color: z.string().default("#f9a8c9"),
  icon: z.string().optional(),
})

export type ExpenseInput = z.infer<typeof expenseSchema>
export type CategoryInput = z.infer<typeof categorySchema>
