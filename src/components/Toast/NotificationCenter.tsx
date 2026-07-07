import { useNotificationStore, ToastType } from '../../stores/notificationStore'
import { X, CheckCircle, AlertTriangle, AlertCircle, Info, Trash2, CheckSquare } from 'lucide-react'
import './toast.css'

const iconMap: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle size={14} />,
  error: <AlertCircle size={14} />,
  warning: <AlertTriangle size={14} />,
  info: <Info size={14} />,
}

export function NotificationCenter() {
  const { toasts, notificationCenterOpen, toggleNotificationCenter, clearHistory, markAllRead } = useNotificationStore()

  if (!notificationCenterOpen) return null

  const historyToasts = toasts // Keep all, dismissed or not, in history

  const formatTime = (timestamp: number) => {
    const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
    const daysDifference = Math.round((timestamp - Date.now()) / (1000 * 60 * 60 * 24))
    if (daysDifference === 0) {
      const minsDifference = Math.round((timestamp - Date.now()) / (1000 * 60))
      if (minsDifference === 0) return 'Just now'
      if (Math.abs(minsDifference) < 60) return rtf.format(minsDifference, 'minute')
      return rtf.format(Math.round(minsDifference / 60), 'hour')
    }
    return rtf.format(daysDifference, 'day')
  }

  return (
    <div className="notification-center">
      <div className="notification-center-header">
        <span className="notification-center-title">Notifications</span>
        <div className="notification-center-actions">
          <button onClick={markAllRead} title="Mark all as read">
            <CheckSquare size={14} />
          </button>
          <button onClick={clearHistory} title="Clear history">
            <Trash2 size={14} />
          </button>
          <button onClick={toggleNotificationCenter} title="Close">
            <X size={14} />
          </button>
        </div>
      </div>
      <div className="notification-center-body">
        {historyToasts.length === 0 ? (
          <div className="notification-center-empty">
            No notifications
          </div>
        ) : (
          historyToasts.map(toast => (
            <div key={toast.id} className={`notification-history-item ${!toast.isRead ? 'unread' : ''}`}>
              <div style={{ color: `var(--color-${toast.type})`, marginTop: '2px' }}>
                {iconMap[toast.type]}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)' }}>
                  {toast.title}
                </span>
                {toast.message && (
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {toast.message}
                  </span>
                )}
              </div>
              <div className="notification-history-time">
                {formatTime(toast.timestamp)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
