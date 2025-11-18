/**
 * Adapter registry
 * Central place to access all configured adapters
 */

import { createNotificationAdapter, INotificationAdapter } from './notification';
import { createExportAdapter, IExportAdapter } from './export';
import { createCalendarAdapter, ICalendarAdapter } from './calendar';

export interface Adapters {
  notification: INotificationAdapter;
  export: IExportAdapter;
  calendar: ICalendarAdapter;
}

class AdapterRegistry {
  private adapters: Adapters;

  constructor() {
    this.adapters = {
      notification: createNotificationAdapter(),
      export: createExportAdapter(),
      calendar: createCalendarAdapter(),
    };
  }

  /**
   * Get all adapters
   */
  getAdapters(): Adapters {
    return this.adapters;
  }

  /**
   * Get notification adapter
   */
  getNotificationAdapter(): INotificationAdapter {
    return this.adapters.notification;
  }

  /**
   * Get export adapter
   */
  getExportAdapter(): IExportAdapter {
    return this.adapters.export;
  }

  /**
   * Get calendar adapter
   */
  getCalendarAdapter(): ICalendarAdapter {
    return this.adapters.calendar;
  }

  /**
   * Replace an adapter (useful for testing or swapping implementations)
   */
  replaceAdapter<K extends keyof Adapters>(
    name: K,
    adapter: Adapters[K]
  ): void {
    this.adapters[name] = adapter;
  }
}

// Export singleton
export const adapterRegistry = new AdapterRegistry();

// Re-export interfaces
export * from './notification';
export * from './export';
export * from './calendar';
