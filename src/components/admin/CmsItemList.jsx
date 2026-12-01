import { useState } from 'react'
import { Trash2, Loader2, AlertCircle, Pencil } from 'lucide-react'

export default function CmsItemList({
  title,
  emptyText = 'No published items yet.',
  items = [],
  getItemMeta,
  onEdit,
  onDelete,
}) {
  const [confirmId, setConfirmId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const handleConfirmDelete = async (id) => {
    setDeletingId(id)
    try {
      await onDelete(id)
    } finally {
      setDeletingId(null)
      setConfirmId(null)
    }
  }

  return (
    <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base sm:text-lg font-semibold text-neutral-900">
          {title}
        </h2>
        <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-600">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-neutral-400 py-4 text-center">{emptyText}</p>
      ) : (
        <div className="divide-y divide-neutral-100">
          {items.map((item) => {
            const meta = getItemMeta(item)
            const isConfirming = confirmId === meta.id
            const isDeleting = deletingId === meta.id

            return (
              <div
                key={meta.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {meta.image ? (
                    <img
                      src={meta.image}
                      alt={meta.title}
                      className="w-12 h-12 rounded-xl object-cover bg-neutral-100 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-neutral-100 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">
                      {meta.title}
                    </p>
                    {meta.subtitle && (
                      <p className="text-xs text-neutral-500 truncate mt-0.5">
                        {meta.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  {isConfirming ? (
                    <div className="flex items-center gap-2 bg-red-50 px-3 py-1.5 rounded-xl">
                      <AlertCircle size={14} className="text-red-600 shrink-0" />
                      <span className="text-xs font-medium text-red-700">
                        Delete?
                      </span>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleConfirmDelete(meta.id)}
                        className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1"
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 size={12} className="animate-spin" />
                            <span>Deleting</span>
                          </>
                        ) : (
                          <span>Confirm</span>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmId(null)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-neutral-100 text-neutral-700 text-xs font-medium transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="px-3 py-1.5 rounded-xl text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Pencil size={13} />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmId(meta.id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium text-neutral-500 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
