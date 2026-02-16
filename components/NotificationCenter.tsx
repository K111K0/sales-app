import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '../i18n/useTranslation';
import { useStore } from '../store';
import { api } from '../services/api';
import type { Notification as AppNotification } from '../types';
import { getNotificationPermissionState, showNativeNotification } from '../utils/deviceNotifications';

const NotificationCenter: React.FC = () => {
  const { language } = useTranslation();
  const { user } = useStore();
  const isRTL = language === 'ar';

  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const unreadBaselineRef = useRef<number | null>(null);

  useEffect(() => {
    unreadBaselineRef.current = null;
  }, [user.id]);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.fetchNotifications();
      setNotifications(data);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Failed to load notifications', error);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      void loadNotifications();
    }
  }, [isOpen, loadNotifications]);

  const unreadCount = useMemo(() => {
    if (!user.id) return 0;
    return notifications.filter((n) => !n.readBy?.includes(user.id)).length;
  }, [notifications, user.id]);

  useEffect(() => {
    if (!user.id) return;

    if (unreadBaselineRef.current === null) {
      unreadBaselineRef.current = unreadCount;
      return;
    }

    const hasNewUnread = unreadCount > unreadBaselineRef.current;
    unreadBaselineRef.current = unreadCount;

    if (!hasNewUnread) return;
    if (getNotificationPermissionState() !== 'granted') return;

    const newestUnread = notifications.find((item) => !item.readBy?.includes(user.id as string));
    if (!newestUnread) return;

    void showNativeNotification(newestUnread.title, {
      body: newestUnread.message,
      tag: `notification-${newestUnread.id}`,
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png'
    });
  }, [notifications, unreadCount, user.id]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (!user.id) return;

      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notificationId
            ? { ...item, readBy: Array.from(new Set([...(item.readBy || []), user.id as string])) }
            : item
        )
      );

      try {
        await api.markNotificationRead(notificationId, user.id);
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error('Failed to mark notification as read', error);
        }
      }
    },
    [user.id]
  );

  const markAllAsRead = useCallback(async () => {
    if (!user.id) return;

    const unreadIds = notifications
      .filter((n) => !n.readBy?.includes(user.id))
      .map((n) => n.id);

    if (unreadIds.length === 0) {
      setIsOpen(false);
      return;
    }

    setNotifications((prev) =>
      prev.map((item) => ({
        ...item,
        readBy: Array.from(new Set([...(item.readBy || []), user.id as string])),
      }))
    );

    await Promise.allSettled(unreadIds.map((id) => api.markNotificationRead(id, user.id)));
    setIsOpen(false);
  }, [notifications, user.id]);

  const getNotificationIcon = (level: AppNotification['level']) => {
    switch (level) {
      case 'success':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        );
      case 'warning':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3.05h16.94a2 2 0 0 0 1.71-3.05L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        );
      case 'error':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        );
      default:
        return (
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
        );
    }
  };

  const getNotificationColor = (level: AppNotification['level']) => {
    switch (level) {
      case 'success':
        return 'text-green-500';
      case 'warning':
        return 'text-yellow-500';
      case 'error':
        return 'text-red-500';
      default:
        return 'text-blue-500';
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-notification-center]')) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isOpen]);

  return (
    <div data-notification-center className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-3 rounded-xl flex items-center justify-center transition-all duration-300 text-glass-muted hover:text-brand-400 hover:bg-brand-400/10"
        title="Notifications"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className={`absolute ${isRTL ? 'right-0' : 'left-0'} top-full mt-2 w-96 max-h-96 overflow-y-auto bg-glass-100 border border-border-glass rounded-2xl shadow-2xl shadow-black/20 backdrop-blur-xl z-50`}
        >
          <div className="sticky top-0 bg-glass-200/80 backdrop-blur px-4 py-3 border-b border-border-glass flex items-center justify-between">
            <h3 className="font-semibold text-strong">Notifications</h3>
            {notifications.length > 0 && (
              <button onClick={markAllAsRead} className="text-xs text-glass-muted hover:text-strong transition-colors">
                Mark all read
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="p-6 text-center text-sm text-glass-muted">Loading...</div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center text-glass-muted">
              <p className="text-sm">No notifications</p>
            </div>
          ) : (
            <div className="divide-y divide-border-glass">
              {notifications.map((notification) => {
                const isRead = user.id ? notification.readBy?.includes(user.id) : true;
                return (
                  <div
                    key={notification.id}
                    onClick={() => void markAsRead(notification.id)}
                    className={`p-4 cursor-pointer transition-all duration-200 ${isRead ? 'bg-glass-100/50 hover:bg-glass-150' : 'bg-brand-500/5 hover:bg-brand-500/10'}`}
                  >
                    <div className="flex gap-3">
                      <div className={`flex-shrink-0 ${getNotificationColor(notification.level)}`}>
                        {getNotificationIcon(notification.level)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className={`font-semibold text-sm ${isRead ? 'text-glass-muted' : 'text-strong'}`}>
                            {notification.title}
                          </h4>
                          {!isRead && <span className="flex-shrink-0 w-2 h-2 rounded-full bg-brand-500 mt-1.5" />}
                        </div>
                        <p className="text-xs text-glass-muted mt-1 line-clamp-2">{notification.message}</p>
                        <p className="text-xs text-glass-muted/60 mt-1.5">{formatTime(notification.created_at)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
