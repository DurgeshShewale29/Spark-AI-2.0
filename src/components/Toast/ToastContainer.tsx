import { useEffect } from 'react'
import { X, CheckCircle, AlertTriangle, AlertCircle, Info } from 'lucide-react'
import { useNotificationStore, ToastType } from '../../stores/notificationStore'
import './toast.css'

const iconMap: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle size={16} />,
  error: <AlertCircle size={16} />,
  warning: <AlertTriangle size={16} />,
  info: <Info size={16} />,
}

export function ToastContainer() {
  const { toasts, dismissToast } = useNotificationStore()

  const activeToasts = toasts.filter((t) => !t.dismissed)

  if (activeToasts.length === 0) return null

  return (
    <div className="toast-container">
      {activeToasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`} style={{ position: 'relative', overflow: 'hidden' }}>
          <div className="toast-icon">{iconMap[toast.type]}</div>
          <div className="toast-body">
            <span className="toast-title">{toast.title}</span>
            {toast.message && <span className="toast-message">{toast.message}</span>}
          </div>
          <div className="toast-actions">
            {toast.actionLabel && toast.onAction && (
              <button
                className="toast-action-btn"
                onClick={() => {
                  toast.onAction?.()
                  dismissToast(toast.id)
                }}
              >
                {toast.actionLabel}
              </button>
            )}
            <button className="toast-close" onClick={() => dismissToast(toast.id)}>
              <X size={14} />
            </button>
          </div>
          {typeof toast.progress === 'number' && (
            <div className="toast-progress-bar">
              <div className="toast-progress-fill" style={{ width: `${toast.progress}%` }} />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
