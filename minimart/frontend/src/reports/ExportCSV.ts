/**
 * Export data to CSV file and trigger download
 */
export function exportCSV<T extends Record<string, unknown>>(
  filename: string,
  data: T[]
): void {
  if (!data || data.length === 0) {
    console.warn('No data to export');
    return;
  }

  // Get headers from first object
  const headers = Object.keys(data[0]);

  // Create CSV content
  const csvContent = [
    // Header row
    headers.join(','),
    // Data rows
    ...data.map((row) =>
      headers
        .map((header) => {
          const value = row[header];
          // Handle different value types
          if (value === null || value === undefined) {
            return '';
          }
          if (typeof value === 'string') {
            // Escape quotes and wrap in quotes if contains comma or quote
            const escaped = value.replace(/"/g, '""');
            return value.includes(',') || value.includes('"') || value.includes('\n')
              ? `"${escaped}"`
              : escaped;
          }
          if (typeof value === 'object') {
            return JSON.stringify(value).replace(/"/g, '""');
          }
          return String(value);
        })
        .join(',')
    ),
  ].join('\n');

  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');

  if (navigator.msSaveBlob) {
    // IE 10+
    navigator.msSaveBlob(blob, filename);
  } else {
    // Modern browsers
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

/**
 * Format date for filename
 */
export function formatDateForFilename(date: Date): string {
  return date.toISOString().split('T')[0];
}

export default exportCSV;

