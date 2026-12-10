import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Archive, ChevronDown, ChevronRight, RotateCcw, Trash2 } from 'lucide-react'
import type { Process } from '../../store/types'
import { useStore } from '../../store/useStore'
import { formatDayShort } from '../../lib/dates'
import { STAGES } from './stages'

export default function HistoryPanel({ processes }: { processes: Process[] }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const unarchiveProcess = useStore((s) => s.unarchiveProcess)
  const deleteProcess = useStore((s) => s.deleteProcess)

  if (processes.length === 0) return null

  const sorted = [...processes].sort((a, b) =>
    (b.closedAt ?? b.updatedAt).localeCompare(a.closedAt ?? a.updatedAt),
  )

  const handleDelete = (p: Process) => {
    if (!window.confirm(t('procesos.confirmDelete'))) return
    deleteProcess(p.id)
  }

  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-5 py-4 text-left"
        aria-expanded={open}
      >
        <span className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
          <Archive className="h-4 w-4 text-slate-400" />
          {t('procesos.history.title')}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
            {processes.length}
          </span>
        </span>
        {open ? (
          <ChevronDown className="h-4 w-4 text-slate-400" />
        ) : (
          <ChevronRight className="h-4 w-4 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="border-t border-slate-100 px-5 py-3 dark:border-slate-700">
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            {t('procesos.history.hint')}
          </p>
          <ul className="flex flex-col divide-y divide-slate-100 dark:divide-slate-700/60">
            {sorted.map((p) => {
              const stage = STAGES.find((s) => s.key === p.stage)
              const closed = p.closedAt ?? p.updatedAt
              return (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                    {p.company} — {p.role}
                  </span>
                  {stage && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${stage.headerBg}`}
                    >
                      {t(stage.labelKey)}
                    </span>
                  )}
                  <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
                    {t('procesos.history.closedAt')}: {formatDayShort(new Date(closed))}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => unarchiveProcess(p.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t('procesos.history.restore')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400"
                      aria-label={t('common.delete')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
