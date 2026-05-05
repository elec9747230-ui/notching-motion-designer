import type { Project, SimResult } from '../types';

export function exportProjectJSON(project: Project): string {
  return JSON.stringify(project, null, 2);
}

export function exportResultJSON(result: SimResult): string {
  return JSON.stringify(result, null, 2);
}

export function downloadJSON(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseProjectJSON(text: string): Project | null {
  try {
    return JSON.parse(text) as Project;
  } catch {
    return null;
  }
}
