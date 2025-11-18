/**
 * Calendar integration adapter interface
 * Implement this to sync sessions with external calendar systems
 */

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startTime: Date;
  endTime?: Date;
  location?: string;
  attendees?: string[];
  metadata?: Record<string, any>;
}

export interface CalendarSyncResult {
  success: boolean;
  externalEventId?: string;
  error?: string;
}

export interface ICalendarAdapter {
  /**
   * Create an event in the external calendar
   */
  createEvent(event: CalendarEvent): Promise<CalendarSyncResult>;

  /**
   * Update an existing calendar event
   */
  updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>
  ): Promise<CalendarSyncResult>;

  /**
   * Delete a calendar event
   */
  deleteEvent(eventId: string): Promise<CalendarSyncResult>;

  /**
   * Sync a batch of events
   */
  syncEvents(events: CalendarEvent[]): Promise<CalendarSyncResult[]>;

  /**
   * Check if adapter is configured
   */
  isConfigured(): boolean;
}

/**
 * Stub calendar adapter for development
 */
export class StubCalendarAdapter implements ICalendarAdapter {
  private events: Map<string, CalendarEvent> = new Map();

  async createEvent(event: CalendarEvent): Promise<CalendarSyncResult> {
    const externalId = `cal_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    this.events.set(externalId, event);

    return {
      success: true,
      externalEventId: externalId,
    };
  }

  async updateEvent(
    eventId: string,
    event: Partial<CalendarEvent>
  ): Promise<CalendarSyncResult> {
    const existing = this.events.get(eventId);
    if (!existing) {
      return {
        success: false,
        error: 'Event not found',
      };
    }

    this.events.set(eventId, { ...existing, ...event });
    return {
      success: true,
      externalEventId: eventId,
    };
  }

  async deleteEvent(eventId: string): Promise<CalendarSyncResult> {
    if (!this.events.has(eventId)) {
      return {
        success: false,
        error: 'Event not found',
      };
    }

    this.events.delete(eventId);
    return {
      success: true,
    };
  }

  async syncEvents(events: CalendarEvent[]): Promise<CalendarSyncResult[]> {
    return Promise.all(events.map((e) => this.createEvent(e)));
  }

  isConfigured(): boolean {
    return true;
  }

  /**
   * Get all synced events (for testing)
   */
  getEvents(): CalendarEvent[] {
    return Array.from(this.events.values());
  }

  /**
   * Clear all events (for testing)
   */
  clear(): void {
    this.events.clear();
  }
}

// Factory function
export function createCalendarAdapter(): ICalendarAdapter {
  return new StubCalendarAdapter();
}
