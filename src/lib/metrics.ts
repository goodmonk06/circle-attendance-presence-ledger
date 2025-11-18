/**
 * Metrics collection abstraction
 * Can be extended to send to Prometheus, DataDog, etc.
 */

import { logger } from './logger';

export enum MetricType {
  COUNTER = 'counter',
  HISTOGRAM = 'histogram',
  GAUGE = 'gauge',
}

interface MetricLabels {
  [key: string]: string | number;
}

interface MetricEntry {
  type: MetricType;
  name: string;
  value: number;
  labels?: MetricLabels;
  timestamp: number;
}

class MetricsCollector {
  private metrics: Map<string, MetricEntry[]> = new Map();
  private counters: Map<string, number> = new Map();
  private gauges: Map<string, number> = new Map();

  /**
   * Increment a counter metric
   */
  counter(name: string, labels?: MetricLabels, increment: number = 1): void {
    const key = this.buildKey(name, labels);
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + increment);

    this.recordMetric({
      type: MetricType.COUNTER,
      name,
      value: current + increment,
      labels,
      timestamp: Date.now(),
    });

    logger.debug('Metric counter recorded', { name, labels, value: current + increment });
  }

  /**
   * Record a histogram value (for timing, sizes, etc.)
   */
  histogram(name: string, value: number, labels?: MetricLabels): void {
    this.recordMetric({
      type: MetricType.HISTOGRAM,
      name,
      value,
      labels,
      timestamp: Date.now(),
    });

    logger.debug('Metric histogram recorded', { name, value, labels });
  }

  /**
   * Set a gauge value (for current state measurements)
   */
  gauge(name: string, value: number, labels?: MetricLabels): void {
    const key = this.buildKey(name, labels);
    this.gauges.set(key, value);

    this.recordMetric({
      type: MetricType.GAUGE,
      name,
      value,
      labels,
      timestamp: Date.now(),
    });

    logger.debug('Metric gauge recorded', { name, value, labels });
  }

  /**
   * Time a function execution
   */
  async time<T>(
    name: string,
    fn: () => Promise<T> | T,
    labels?: MetricLabels
  ): Promise<T> {
    const start = Date.now();
    try {
      const result = await fn();
      const duration = Date.now() - start;
      this.histogram(`${name}_duration_ms`, duration, labels);
      return result;
    } catch (error) {
      const duration = Date.now() - start;
      this.histogram(`${name}_duration_ms`, duration, { ...labels, error: 'true' });
      throw error;
    }
  }

  /**
   * Get current metrics summary
   */
  getSummary(): {
    counters: Record<string, number>;
    gauges: Record<string, number>;
    totalMetrics: number;
  } {
    return {
      counters: Object.fromEntries(this.counters),
      gauges: Object.fromEntries(this.gauges),
      totalMetrics: this.metrics.size,
    };
  }

  /**
   * Get metrics for a specific name
   */
  getMetrics(name: string): MetricEntry[] {
    return this.metrics.get(name) || [];
  }

  /**
   * Clear all metrics (useful for testing)
   */
  clear(): void {
    this.metrics.clear();
    this.counters.clear();
    this.gauges.clear();
  }

  private buildKey(name: string, labels?: MetricLabels): string {
    if (!labels || Object.keys(labels).length === 0) {
      return name;
    }

    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(',');

    return `${name}{${labelStr}}`;
  }

  private recordMetric(entry: MetricEntry): void {
    const existing = this.metrics.get(entry.name) || [];
    existing.push(entry);

    // Keep only last 1000 entries per metric to prevent memory bloat
    if (existing.length > 1000) {
      existing.shift();
    }

    this.metrics.set(entry.name, existing);
  }
}

// Export singleton instance
export const metrics = new MetricsCollector();

// Export class for testing
export { MetricsCollector };

// Common metric names as constants
export const METRICS = {
  // API metrics
  API_REQUEST: 'api_request_total',
  API_DURATION: 'api_request_duration',
  API_ERROR: 'api_error_total',

  // Domain metrics
  SESSION_CREATED: 'session_created_total',
  SESSION_DELETED: 'session_deleted_total',
  ATTENDANCE_RECORDED: 'attendance_recorded_total',
  ATTENDANCE_UPDATED: 'attendance_updated_total',

  // Database metrics
  DB_QUERY: 'db_query_total',
  DB_QUERY_DURATION: 'db_query_duration',
  DB_ERROR: 'db_error_total',

  // Business metrics
  ACTIVE_SESSIONS: 'active_sessions_count',
  ACTIVE_MEMBERS: 'active_members_count',
  ATTENDANCE_RATE: 'attendance_rate_percent',
  STREAK_ACHIEVED: 'streak_achieved_total',
} as const;
