"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Pencil } from "lucide-react"
import type { EventDetails } from "@gettinhitched/types"
import { Button } from "@/components/ui/button"

const EventForm = dynamic(() => import("./EventForm").then(module => module.EventForm), {
  loading: () => <span role="status" className="text-base text-[#594340]">Opening form…</span>,
})

export function EditEventButton({ event }: { event: EventDetails }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button size="touch" variant="outline" onClick={() => setOpen(true)}><Pencil /> Edit event</Button>
      {open && <EventForm event={event} onClose={() => setOpen(false)} />}
    </>
  )
}
