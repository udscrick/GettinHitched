import { NextResponse } from "next/server"
import { markBatchSent } from "@/actions/invitations"

export async function POST(_request: Request, { params }: { params: { batchId: string } }) {
  try {
    return NextResponse.json({ batch: await markBatchSent(params.batchId) })
  } catch (error) {
    if (error instanceof Error && error.message === "Invitation batch not found.") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    throw error
  }
}
