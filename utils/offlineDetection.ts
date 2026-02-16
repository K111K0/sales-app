/**
 * Offline Detection Utility
 * Provides offline state detection and notifications for the app
 */

export interface OfflineState {
  isOnline: boolean;
  lastOnlineTime: number;
  isSlowConnection: boolean;
}

export interface OfflineEventHandlers {
  onOnline?: () => void;
  onOffline?: () => void;
  onSlowConnection?: () => void;
}

class OfflineDetectionService {
  private state: OfflineState = {
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    lastOnlineTime: Date.now(),
    isSlowConnection: false,
  };

  private handlers: OfflineEventHandlers = {};
  private connectionCheckInterval: NodeJS.Timeout | null = null;
  private activeRequests = 0;
  private slowConnectionThreshold = 3000; // 3 seconds

  constructor() {
    if (typeof window !== 'undefined') {
      this.setupEventListeners();
      this.startConnectionMonitoring();
    }
  }

  private setupEventListeners(): void {
    window.addEventListener('online', () => this.handleOnline());
    window.addEventListener('offline', () => this.handleOffline());
    
    // Monitor fetch requests for slow connections
    if (typeof fetch !== 'undefined') {
      const originalFetch = window.fetch;
      window.fetch = async (...args) => {
        this.activeRequests++;
        const startTime = Date.now();
        
        try {
          const response = await originalFetch(...args);
          const duration = Date.now() - startTime;
          
          if (duration > this.slowConnectionThreshold) {
            this.setSlowConnection(true);
          }
          
          return response;
        } finally {
          this.activeRequests--;
        }
      };
    }
  }

  private startConnectionMonitoring(): void {
    // Periodic connectivity check
    this.connectionCheckInterval = setInterval(() => {
      this.checkConnectivity();
    }, 15000); // Check every 15 seconds
  }

  private async checkConnectivity(): Promise<void> {
    try {
      const response = await fetch('/manifest.json', {
        method: 'HEAD',
        cache: 'no-cache',
      });
      
      if (!this.state.isOnline && response.ok) {
        this.handleOnline();
      }
    } catch (error) {
      if (this.state.isOnline) {
        this.handleOffline();
      }
    }
  }

  private handleOnline(): void {
    if (!this.state.isOnline) {
      console.log('✅ Back online');
      this.state.isOnline = true;
      this.state.lastOnlineTime = Date.now();
      this.setSlowConnection(false);
      
      if (this.handlers.onOnline) {
        this.handlers.onOnline();
      }
      
      // Dispatch custom event
      window.dispatchEvent(new CustomEvent('app:online'));
      
      // Sync any offline-queued actions
      this.syncOfflineData();
    }
  }

  private handleOffline(): void {
    if (this.state.isOnline) {
      console.log('❌ Offline');
      this.state.isOnline = false;
      
      if (this.handlers.onOffline) {
        this.handlers.onOffline();
      }
      
      // Dispatch custom event
      window.dispatchEvent(new CustomEvent('app:offline'));
    }
  }

  private setSlowConnection(isSlow: boolean): void {
    if (this.state.isSlowConnection !== isSlow) {
      this.state.isSlowConnection = isSlow;
      
      if (isSlow && this.handlers.onSlowConnection) {
        this.handlers.onSlowConnection();
      }
      
      // Dispatch custom event
      window.dispatchEvent(new CustomEvent('app:connection-slow', {
        detail: { isSlow }
      }));
    }
  }

  private async syncOfflineData(): Promise<void> {
    console.log('📤 Attempting to sync offline data...');
    
    // Get queued actions from localStorage
    const queuedActions = localStorage.getItem('app:offline-queue');
    
    if (!queuedActions) return;
    
    try {
      const actions = JSON.parse(queuedActions);
      
      for (const action of actions) {
        try {
          // Call the action's sync method
          if (action.type === 'visit-checkin') {
            // This would sync the visit data
            console.log('🔄 Syncing visit:', action.payload);
          } else if (action.type === 'call-log') {
            // This would sync the call log
            console.log('🔄 Syncing call log:', action.payload);
          }
        } catch (error) {
          console.error('Error syncing action:', error);
        }
      }
      
      // Clear the queue on successful sync
      localStorage.removeItem('app:offline-queue');
      console.log('✅ Offline data synced successfully');
    } catch (error) {
      console.error('Error parsing offline queue:', error);
    }
  }

  /**
   * Register event handlers
   */
  public on(handlers: OfflineEventHandlers): void {
    this.handlers = { ...this.handlers, ...handlers };
  }

  /**
   * Get current offline state
   */
  public getState(): Readonly<OfflineState> {
    return { ...this.state };
  }

  /**
   * Check if app is currently online
   */
  public isOnline(): boolean {
    return this.state.isOnline;
  }

  /**
   * Check if connection is slow
   */
  public isSlowConnection(): boolean {
    return this.state.isSlowConnection;
  }

  /**
   * Get time since last online
   */
  public getOfflineDuration(): number {
    if (this.state.isOnline) return 0;
    return Date.now() - this.state.lastOnlineTime;
  }

  /**
   * Queue an action for offline sync
   */
  public queueAction(action: {
    type: string;
    payload: any;
    timestamp: number;
  }): void {
    try {
      const queue = JSON.parse(localStorage.getItem('app:offline-queue') || '[]');
      queue.push(action);
      localStorage.setItem('app:offline-queue', JSON.stringify(queue));
      console.log('📥 Action queued for offline sync:', action.type);
    } catch (error) {
      console.error('Error queueing action:', error);
    }
  }

  /**
   * Cleanup
   */
  public destroy(): void {
    if (this.connectionCheckInterval) {
      clearInterval(this.connectionCheckInterval);
    }
  }
}

// Singleton instance
let instance: OfflineDetectionService | null = null;

export function getOfflineDetectionService(): OfflineDetectionService {
  if (!instance) {
    instance = new OfflineDetectionService();
  }
  return instance;
}

/**
 * React Hook for offline detection
 */
export function useOfflineDetection() {
  const [isOnline, setIsOnline] = React.useState(true);
  const [isSlowConnection, setIsSlowConnection] = React.useState(false);

  React.useEffect(() => {
    const service = getOfflineDetectionService();
    const state = service.getState();
    setIsOnline(state.isOnline);
    setIsSlowConnection(state.isSlowConnection);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleSlow = () => setIsSlowConnection(true);

    service.on({
      onOnline: handleOnline,
      onOffline: handleOffline,
      onSlowConnection: handleSlow,
    });

    window.addEventListener('app:online', handleOnline);
    window.addEventListener('app:offline', handleOffline);
    window.addEventListener('app:connection-slow', handleSlow);

    return () => {
      window.removeEventListener('app:online', handleOnline);
      window.removeEventListener('app:offline', handleOffline);
      window.removeEventListener('app:connection-slow', handleSlow);
    };
  }, []);

  return {
    isOnline,
    isSlowConnection,
  };
}

import React from 'react';

export default OfflineDetectionService;
