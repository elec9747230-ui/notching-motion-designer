import type { Project } from '../types';

const STORAGE_KEY = 'nmd.projects.v1';

export class ProjectStore {
  list(): Project[] {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as Project[];
    } catch {
      return [];
    }
  }

  save(p: Project): void {
    const all = this.list();
    const idx = all.findIndex((x) => x.id === p.id);
    if (idx >= 0) all[idx] = p;
    else all.push(p);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }

  load(id: string): Project | null {
    return this.list().find((p) => p.id === id) ?? null;
  }

  remove(id: string): void {
    const all = this.list().filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }
}
