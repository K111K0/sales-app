export type NotificationPermissionState = NotificationPermission | 'unsupported';

export const supportsNativeNotifications = (): boolean => {
  return typeof window !== 'undefined' && 'Notification' in window;
};

export const getNotificationPermissionState = (): NotificationPermissionState => {
  if (!supportsNativeNotifications()) return 'unsupported';
  return Notification.permission;
};

export const requestNativeNotificationPermission = async (): Promise<NotificationPermissionState> => {
  if (!supportsNativeNotifications()) return 'unsupported';
  return Notification.requestPermission();
};

export const showNativeNotification = async (
  title: string,
  options?: NotificationOptions
): Promise<boolean> => {
  if (!supportsNativeNotifications() || Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration?.showNotification) {
        await registration.showNotification(title, options);
        return true;
      }
    }

    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
};
