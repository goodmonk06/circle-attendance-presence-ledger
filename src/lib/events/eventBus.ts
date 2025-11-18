/**
 * Event bus for domain events
 * Supports both synchronous and asynchronous event handlers
 */

import { logger } from '../logger';
import { metrics, METRICS } from '../metrics';
import { DomainEvent, EventType } from './types';

export type EventHandler<T extends DomainEvent = DomainEvent> = (
  event: T
) => Promise<void> | void;

class EventBus {
  private handlers: Map<EventType, Set<EventHandler>> = new Map();
  private globalHandlers: Set<EventHandler> = new Set();

  /**
   * Subscribe to a specific event type
   */
  on<T extends DomainEvent>(
    eventType: T['type'],
    handler: EventHandler<T>
  ): () => void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, new Set());
    }

    this.handlers.get(eventType)!.add(handler as EventHandler);

    logger.debug('Event handler registered', { eventType });

    // Return unsubscribe function
    return () => {
      this.off(eventType, handler);
    };
  }

  /**
   * Unsubscribe from a specific event type
   */
  off<T extends DomainEvent>(eventType: T['type'], handler: EventHandler<T>): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      handlers.delete(handler as EventHandler);
    }
  }

  /**
   * Subscribe to all events
   */
  onAny(handler: EventHandler): () => void {
    this.globalHandlers.add(handler);
    return () => {
      this.globalHandlers.delete(handler);
    };
  }

  /**
   * Emit an event
   */
  async emit(event: DomainEvent): Promise<void> {
    logger.debug('Event emitted', { type: event.type, id: event.id });
    metrics.counter('event_emitted_total', { type: event.type });

    // Get type-specific handlers
    const typeHandlers = this.handlers.get(event.type) || new Set();

    // Combine with global handlers
    const allHandlers = [...Array.from(typeHandlers), ...Array.from(this.globalHandlers)];

    // Execute all handlers
    const promises = allHandlers.map(async (handler) => {
      try {
        await handler(event);
      } catch (error) {
        logger.error(`Event handler failed for ${event.type}`, error as Error, {
          eventId: event.id,
          eventType: event.type,
        });
        metrics.counter('event_handler_error_total', { type: event.type });
      }
    });

    await Promise.all(promises);
  }

  /**
   * Emit multiple events in sequence
   */
  async emitMany(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      await this.emit(event);
    }
  }

  /**
   * Clear all handlers (useful for testing)
   */
  clear(): void {
    this.handlers.clear();
    this.globalHandlers.clear();
  }

  /**
   * Get handler count for debugging
   */
  getHandlerCount(eventType?: EventType): number {
    if (eventType) {
      return (this.handlers.get(eventType)?.size || 0) + this.globalHandlers.size;
    }

    let total = this.globalHandlers.size;
    this.handlers.forEach((handlers) => {
      total += handlers.size;
    });
    return total;
  }
}

// Export singleton
export const eventBus = new EventBus();

// Helper function to create events with auto-generated ID
export function createEvent<T extends DomainEvent>(
  type: T['type'],
  payload: T['payload'],
  metadata?: Record<string, any>
): T {
  return {
    id: `evt_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    type,
    timestamp: new Date(),
    payload,
    metadata,
  } as T;
}
