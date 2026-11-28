import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react"
import { authApi, weddingApi, eventsApi, setToken, MeUser, Wedding, WeddingEvent } from "../lib/api"
import { storage } from "../lib/storage"

interface AppState {
  user: MeUser | null
  wedding: Wedding | null
  events: WeddingEvent[]
  activeEventId: string | null
  role: string | null
  isLoading: boolean
}

interface AppContextValue extends AppState {
  signIn: (email: string, password: string) => Promise<void>
  signInWithFamilyCode: (phone: string, code: string, name?: string) => Promise<boolean>
  signInWithCode: (name: string, code: string) => Promise<void>
  refreshEvents: (force?: boolean) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  setActiveEventId: (id: string) => void
  refreshWedding: () => Promise<void>
  setWedding: (w: Wedding) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>({
    user: null,
    wedding: null,
    events: [],
    activeEventId: null,
    role: null,
    isLoading: true,
  })

  const lastEventsRead = useRef(0)
  const sessionGeneration = useRef(0)

  const loadFromToken = useCallback(async (token: string) => {
    const generation = ++sessionGeneration.current
    setToken(token)
    const { user, wedding, events, role } = await authApi.me()
    if (generation !== sessionGeneration.current) return
    lastEventsRead.current = Date.now()
    setState({
      user,
      wedding,
      events: events ?? [],
      activeEventId: events?.[0]?.id ?? null,
      role,
      isLoading: false,
    })
  }, [])

  useEffect(() => {
    storage.getToken().then(async (token) => {
      if (token) {
        try {
          await loadFromToken(token)
        } catch {
          await storage.clearToken()
          setToken(null)
          setState(s => ({ ...s, isLoading: false }))
        }
      } else {
        setState(s => ({ ...s, isLoading: false }))
      }
    })
  }, [loadFromToken])

  async function startSession(token: string) {
    await storage.setToken(token)
    try {
      await loadFromToken(token)
    } catch (error) {
      setToken(null)
      await storage.clearToken()
      throw error
    }
  }

  const signIn = async (email: string, password: string) => {
    const { token } = await authApi.login(email, password)
    await startSession(token)
  }

  const signInWithFamilyCode = async (phone: string, code: string, name?: string) => {
    const result = await authApi.loginWithFamilyCode(phone, code, name)
    if ("needsName" in result) return false
    await startSession(result.token)
    return true
  }

  const signInWithCode = async (name: string, code: string) => {
    const { token } = await authApi.loginWithCode(name, code)
    await startSession(token)
  }

  const refreshEvents = useCallback(async (force = false) => {
    if (!force && Date.now() - lastEventsRead.current < 15_000) return
    const generation = sessionGeneration.current
    const { events } = await eventsApi.list()
    if (generation !== sessionGeneration.current) return
    lastEventsRead.current = Date.now()
    setState(current => ({
      ...current,
      events,
      activeEventId: events.some(event => event.id === current.activeEventId) ? current.activeEventId : events[0]?.id ?? null,
    }))
  }, [])

  const signUp = async (name: string, email: string, password: string) => {
    const { token } = await authApi.register(name, email, password)
    await startSession(token)
  }

  const signOut = async () => {
    sessionGeneration.current++
    lastEventsRead.current = 0
    await storage.clearToken()
    setToken(null)
    setState({
      user: null,
      wedding: null,
      events: [],
      activeEventId: null,
      role: null,
      isLoading: false,
    })
  }

  const setActiveEventId = (id: string) => {
    setState(s => ({ ...s, activeEventId: id }))
  }

  const refreshWedding = async () => {
    const { wedding, role } = await weddingApi.get()
    setState(s => ({ ...s, wedding, role }))
  }

  const setWedding = (wedding: Wedding) => {
    lastEventsRead.current = 0
    setState(s => ({ ...s, wedding, role: s.role ?? "OWNER" }))
  }

  return (
    <AppContext.Provider value={{ ...state, signIn, signInWithFamilyCode, signInWithCode, signUp, signOut, refreshEvents, setActiveEventId, refreshWedding, setWedding }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error("useApp must be used within AppProvider")
  return ctx
}
