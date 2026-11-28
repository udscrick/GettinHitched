import { NextResponse } from "next/server"
import { deleteBatch } from "@/actions/invitations"

export async function DELETE(_request: Request, { params }: { params: { batchId: string } }) {
  try {
    await deleteBatch(params.batchId)
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof Error && error.message === "Invitation batch not found.") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    throw error
  }
}
