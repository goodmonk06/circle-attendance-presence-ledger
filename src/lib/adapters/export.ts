/**
 * Data export adapter interface
 * Implement this to export attendance data in various formats
 */

export enum ExportFormat {
  CSV = 'csv',
  JSON = 'json',
  EXCEL = 'excel',
  PDF = 'pdf',
}

export interface ExportOptions {
  format: ExportFormat;
  filters?: Record<string, any>;
  fields?: string[];
  includeHeaders?: boolean;
}

export interface ExportResult {
  success: boolean;
  data?: Buffer | string;
  filename?: string;
  mimeType?: string;
  error?: string;
}

export interface IExportAdapter {
  /**
   * Export attendance records
   */
  exportAttendanceRecords(
    records: any[],
    options: ExportOptions
  ): Promise<ExportResult>;

  /**
   * Export session data
   */
  exportSessions(sessions: any[], options: ExportOptions): Promise<ExportResult>;

  /**
   * Export community report
   */
  exportCommunityReport(
    report: any,
    options: ExportOptions
  ): Promise<ExportResult>;

  /**
   * Check supported formats
   */
  getSupportedFormats(): ExportFormat[];
}

/**
 * Basic export adapter with JSON and CSV support
 */
export class BasicExportAdapter implements IExportAdapter {
  async exportAttendanceRecords(
    records: any[],
    options: ExportOptions
  ): Promise<ExportResult> {
    switch (options.format) {
      case ExportFormat.JSON:
        return this.exportAsJSON(records, 'attendance_records.json');
      case ExportFormat.CSV:
        return this.exportAsCSV(records, 'attendance_records.csv', [
          'id',
          'sessionRefId',
          'memberId',
          'status',
          'checkInAt',
          'checkOutAt',
        ]);
      default:
        return {
          success: false,
          error: `Format ${options.format} not supported`,
        };
    }
  }

  async exportSessions(
    sessions: any[],
    options: ExportOptions
  ): Promise<ExportResult> {
    switch (options.format) {
      case ExportFormat.JSON:
        return this.exportAsJSON(sessions, 'sessions.json');
      case ExportFormat.CSV:
        return this.exportAsCSV(sessions, 'sessions.csv', [
          'id',
          'communityId',
          'sessionType',
          'scheduledAt',
          'capacity',
        ]);
      default:
        return {
          success: false,
          error: `Format ${options.format} not supported`,
        };
    }
  }

  async exportCommunityReport(
    report: any,
    options: ExportOptions
  ): Promise<ExportResult> {
    switch (options.format) {
      case ExportFormat.JSON:
        return this.exportAsJSON(report, 'community_report.json');
      default:
        return {
          success: false,
          error: `Format ${options.format} not supported for reports`,
        };
    }
  }

  getSupportedFormats(): ExportFormat[] {
    return [ExportFormat.JSON, ExportFormat.CSV];
  }

  private exportAsJSON(data: any, filename: string): ExportResult {
    const jsonData = JSON.stringify(data, null, 2);
    return {
      success: true,
      data: jsonData,
      filename,
      mimeType: 'application/json',
    };
  }

  private exportAsCSV(
    data: any[],
    filename: string,
    fields: string[]
  ): ExportResult {
    if (data.length === 0) {
      return {
        success: true,
        data: '',
        filename,
        mimeType: 'text/csv',
      };
    }

    // Build CSV
    const headers = fields.join(',');
    const rows = data.map((row) => {
      return fields
        .map((field) => {
          const value = row[field];
          if (value === null || value === undefined) return '';
          if (typeof value === 'string' && value.includes(',')) {
            return `"${value}"`;
          }
          return String(value);
        })
        .join(',');
    });

    const csv = [headers, ...rows].join('\n');

    return {
      success: true,
      data: csv,
      filename,
      mimeType: 'text/csv',
    };
  }
}

// Factory function
export function createExportAdapter(): IExportAdapter {
  return new BasicExportAdapter();
}
