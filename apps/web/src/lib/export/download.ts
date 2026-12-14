import { ExporterFactory, type ExportFormat, type TableData } from './exporters';

/** Mijoz kodi: fabrikadan eksportchi oladi va natijani yuklab beradi (yoki chop etish oynasini ochadi) */
export function exportTable(format: ExportFormat, data: TableData, filename: string) {
  const exporter = ExporterFactory.create(format);
  const content = exporter.render(data);

  if (format === 'html') {
    const win = window.open('', '_blank');
    if (win) {
      win.document.write(content);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 300);
      return;
    }
  }

  const blob = new Blob([content], { type: exporter.mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.${exporter.extension}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
