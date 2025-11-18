/**
 * Notification adapter interface
 * Implement this interface to send notifications via email, SMS, push, etc.
 */

export interface NotificationPayload {
  recipientId: string;
  subject: string;
  body: string;
  metadata?: Record<string, any>;
}

export interface NotificationResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface INotificationAdapter {
  /**
   * Send a notification to a recipient
   */
  send(payload: NotificationPayload): Promise<NotificationResult>;

  /**
   * Send bulk notifications
   */
  sendBulk(payloads: NotificationPayload[]): Promise<NotificationResult[]>;

  /**
   * Check if the adapter is configured and ready
   */
  isReady(): boolean;
}

/**
 * In-memory stub implementation for development
 */
export class InMemoryNotificationAdapter implements INotificationAdapter {
  private sentNotifications: NotificationPayload[] = [];

  async send(payload: NotificationPayload): Promise<NotificationResult> {
    this.sentNotifications.push(payload);
    return {
      success: true,
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    };
  }

  async sendBulk(payloads: NotificationPayload[]): Promise<NotificationResult[]> {
    return Promise.all(payloads.map((p) => this.send(p)));
  }

  isReady(): boolean {
    return true;
  }

  /**
   * Get sent notifications (for testing)
   */
  getSentNotifications(): NotificationPayload[] {
    return [...this.sentNotifications];
  }

  /**
   * Clear sent notifications (for testing)
   */
  clear(): void {
    this.sentNotifications = [];
  }
}

/**
 * Console-based notification adapter for debugging
 */
export class ConsoleNotificationAdapter implements INotificationAdapter {
  async send(payload: NotificationPayload): Promise<NotificationResult> {
    console.log('[NOTIFICATION]', {
      to: payload.recipientId,
      subject: payload.subject,
      body: payload.body,
    });

    return {
      success: true,
      messageId: `console_${Date.now()}`,
    };
  }

  async sendBulk(payloads: NotificationPayload[]): Promise<NotificationResult[]> {
    return Promise.all(payloads.map((p) => this.send(p)));
  }

  isReady(): boolean {
    return true;
  }
}

// Factory function to get the appropriate adapter
export function createNotificationAdapter(): INotificationAdapter {
  const adapterType = process.env.NOTIFICATION_ADAPTER || 'console';

  switch (adapterType) {
    case 'memory':
      return new InMemoryNotificationAdapter();
    case 'console':
    default:
      return new ConsoleNotificationAdapter();
  }
}
