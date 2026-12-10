import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  ARCHIVE_AFTER_DAYS,
  backfillClosedAt,
  emptyData,
  isClosedStage,
  normalizeStage,
  SCHEMA_VERSION,
  type AppEvent,
  type DataState,
  type Language,
  type Link,
  type Process,
  type Question,
  type QuestionCategory,
  type Quote,
  type Skill,
  type ThemeSetting,
} from './types'

interface StoreActions {
  replaceAll: (data: DataState) => void
  markExported: () => void
  resetAll: () => void
  setTheme: (theme: ThemeSetting) => void
  setLang: (lang: Language) => void
  addProcess: (
    input: Omit<Process, 'id' | 'createdAt' | 'updatedAt'>,
  ) => Process
  updateProcess: (
    id: string,
    patch: Partial<Omit<Process, 'id' | 'createdAt'>>,
  ) => void
  deleteProcess: (id: string) => void
  archiveProcess: (id: string) => void
  unarchiveProcess: (id: string) => void
  archiveStaleProcesses: () => void
  addEvent: (input: Omit<AppEvent, 'id' | 'createdAt'>) => AppEvent
  updateEvent: (
    id: string,
    patch: Partial<Omit<AppEvent, 'id' | 'createdAt'>>,
  ) => void
  deleteEvent: (id: string) => void
  addSkill: (input: Omit<Skill, 'id' | 'createdAt'>) => Skill
  updateSkill: (
    id: string,
    patch: Partial<Omit<Skill, 'id' | 'createdAt'>>,
  ) => void
  deleteSkill: (id: string) => void
  addLink: (input: Omit<Link, 'id' | 'createdAt'>) => Link
  updateLink: (
    id: string,
    patch: Partial<Omit<Link, 'id' | 'createdAt'>>,
  ) => void
  deleteLink: (id: string) => void
  reorderLinks: (activeId: string, overId: string) => void
  addQuote: (input: Omit<Quote, 'id' | 'createdAt'>) => Quote
  updateQuote: (
    id: string,
    patch: Partial<Omit<Quote, 'id' | 'createdAt'>>,
  ) => void
  deleteQuote: (id: string) => void
  reorderQuotes: (activeId: string, overId: string) => void
  addQuestionCategory: (input: Omit<QuestionCategory, 'id' | 'createdAt'>) => QuestionCategory
  updateQuestionCategory: (id: string, name: string) => void
  deleteQuestionCategory: (id: string) => void
  reorderQuestionCategories: (activeId: string, overId: string) => void
  addQuestion: (input: Omit<Question, 'id' | 'createdAt'>) => Question
  updateQuestion: (
    id: string,
    patch: Partial<Omit<Question, 'id' | 'createdAt'>>,
  ) => void
  deleteQuestion: (id: string) => void
  reorderQuestions: (categoryId: string, activeId: string, overId: string) => void
}

export type Store = DataState & StoreActions

export const useStore = create<Store>()(
  persist(
    (set) => ({
      ...emptyData(),

      replaceAll: (data) =>
        set({
          schemaVersion: SCHEMA_VERSION,
          processes: data.processes,
          events: data.events,
          skills: data.skills,
          links: data.links,
          questionCategories: data.questionCategories,
          questions: data.questions,
          quotes: data.quotes,
          lastExportAt: data.lastExportAt,
          theme: data.theme,
          lang: data.lang,
        }),

      markExported: () => set({ lastExportAt: new Date().toISOString() }),

      resetAll: () => {
        const { theme, lang } = useStore.getState()
        set({ ...emptyData(), theme, lang })
      },

      setTheme: (theme) => set({ theme }),

      setLang: (lang) => set({ lang }),

      addProcess: (input) => {
        const now = new Date().toISOString()
        const process: Process = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
          ...(isClosedStage(input.stage) ? { closedAt: now } : {}),
        }
        set((s) => ({ processes: [...s.processes, process] }))
        return process
      },

      updateProcess: (id, patch) =>
        set((s) => ({
          processes: s.processes.map((p) => {
            if (p.id !== id) return p
            const next: Process = {
              ...p,
              ...patch,
              updatedAt: new Date().toISOString(),
            }
            const stage = patch.stage ?? p.stage
            if (isClosedStage(stage)) {
              if (!next.closedAt) next.closedAt = next.updatedAt
            } else {
              next.closedAt = undefined
            }
            return next
          }),
        })),

      deleteProcess: (id) =>
        set((s) => ({
          processes: s.processes.filter((p) => p.id !== id),
          events: s.events.filter((e) => e.processId !== id),
        })),

      archiveProcess: (id) =>
        set((s) => ({
          processes: s.processes.map((p) =>
            p.id === id && !p.archivedAt
              ? { ...p, archivedAt: new Date().toISOString() }
              : p,
          ),
        })),

      unarchiveProcess: (id) =>
        set((s) => ({
          processes: s.processes.map((p) =>
            p.id === id ? { ...p, archivedAt: undefined } : p,
          ),
        })),

      archiveStaleProcesses: () =>
        set((s) => {
          const cutoff = Date.now() - ARCHIVE_AFTER_DAYS * 24 * 60 * 60 * 1000
          let changed = false
          const processes = s.processes.map((p) => {
            if (p.archivedAt || !p.closedAt) return p
            if (new Date(p.closedAt).getTime() > cutoff) return p
            changed = true
            return { ...p, archivedAt: new Date().toISOString() }
          })
          return changed ? { processes } : s
        }),

      addEvent: (input) => {
        const event: AppEvent = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ events: [...s.events, event] }))
        return event
      },

      updateEvent: (id, patch) =>
        set((s) => ({
          events: s.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        })),

      deleteEvent: (id) =>
        set((s) => ({ events: s.events.filter((e) => e.id !== id) })),

      addSkill: (input) => {
        const skill: Skill = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ skills: [...s.skills, skill] }))
        return skill
      },

      updateSkill: (id, patch) =>
        set((s) => ({
          skills: s.skills.map((sk) => (sk.id === id ? { ...sk, ...patch } : sk)),
        })),

      deleteSkill: (id) =>
        set((s) => ({ skills: s.skills.filter((sk) => sk.id !== id) })),

      addLink: (input) => {
        const link: Link = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ links: [...s.links, link] }))
        return link
      },

      updateLink: (id, patch) =>
        set((s) => ({
          links: s.links.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        })),

      deleteLink: (id) =>
        set((s) => ({ links: s.links.filter((l) => l.id !== id) })),

      reorderLinks: (activeId, overId) =>
        set((s) => {
          const from = s.links.findIndex((l) => l.id === activeId)
          const to = s.links.findIndex((l) => l.id === overId)
          if (from === -1 || to === -1 || from === to) return s
          const links = [...s.links]
          const [moved] = links.splice(from, 1)
          links.splice(to, 0, moved)
          return { links }
        }),

      addQuote: (input) => {
        const quote: Quote = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ quotes: [...s.quotes, quote] }))
        return quote
      },

      updateQuote: (id, patch) =>
        set((s) => ({
          quotes: s.quotes.map((l) => (l.id === id ? { ...l, ...patch } : l)),
        })),

      deleteQuote: (id) =>
        set((s) => ({ quotes: s.quotes.filter((l) => l.id !== id) })),

      reorderQuotes: (activeId, overId) =>
        set((s) => {
          const from = s.quotes.findIndex((l) => l.id === activeId)
          const to = s.quotes.findIndex((l) => l.id === overId)
          if (from === -1 || to === -1 || from === to) return s
          const quotes = [...s.quotes]
          const [moved] = quotes.splice(from, 1)
          quotes.splice(to, 0, moved)
          return { quotes }
        }),

      addQuestionCategory: (input) => {
        const category: QuestionCategory = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ questionCategories: [...s.questionCategories, category] }))
        return category
      },

      updateQuestionCategory: (id, name) =>
        set((s) => ({
          questionCategories: s.questionCategories.map((c) =>
            c.id === id ? { ...c, name } : c,
          ),
        })),

      deleteQuestionCategory: (id) =>
        set((s) => ({
          questionCategories: s.questionCategories.filter((c) => c.id !== id),
          questions: s.questions.filter((q) => q.categoryId !== id),
        })),

      reorderQuestionCategories: (activeId, overId) =>
        set((s) => {
          const from = s.questionCategories.findIndex((c) => c.id === activeId)
          const to = s.questionCategories.findIndex((c) => c.id === overId)
          if (from === -1 || to === -1 || from === to) return s
          const questionCategories = [...s.questionCategories]
          const [moved] = questionCategories.splice(from, 1)
          questionCategories.splice(to, 0, moved)
          return { questionCategories }
        }),

      addQuestion: (input) => {
        const question: Question = {
          ...input,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ questions: [...s.questions, question] }))
        return question
      },

      updateQuestion: (id, patch) =>
        set((s) => ({
          questions: s.questions.map((q) => (q.id === id ? { ...q, ...patch } : q)),
        })),

      deleteQuestion: (id) =>
        set((s) => ({ questions: s.questions.filter((q) => q.id !== id) })),

      reorderQuestions: (categoryId, activeId, overId) =>
        set((s) => {
          const positions: number[] = []
          const group: Question[] = []
          s.questions.forEach((q, i) => {
            if (q.categoryId === categoryId) {
              positions.push(i)
              group.push(q)
            }
          })
          const from = group.findIndex((q) => q.id === activeId)
          const to = group.findIndex((q) => q.id === overId)
          if (from === -1 || to === -1 || from === to) return s
          const [moved] = group.splice(from, 1)
          group.splice(to, 0, moved)
          const questions = [...s.questions]
          positions.forEach((idx, i) => {
            questions[idx] = group[i]
          })
          return { questions }
        }),
    }),
    {
      name: 'job-tracker-data',
      version: 3,
      migrate: (persisted) => {
        const state = persisted as { processes?: Process[] } | undefined
        if (state?.processes) {
          state.processes = state.processes.map((p) =>
            backfillClosedAt({ ...p, stage: normalizeStage(p.stage) }),
          )
        }
        return persisted as DataState
      },
    },
  ),
)
