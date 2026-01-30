import type { ExportResult, ExportDestination, ExportAdapter } from '@/types';

export type { ExportAdapter, ExportResult, ExportDestination };

// Registry for export adapters
const adapters: Map<string, ExportAdapter> = new Map();

export function registerAdapter(id: string, adapter: ExportAdapter): void {
  adapters.set(id, adapter);
}

export function getAdapter(id: string): ExportAdapter | undefined {
  return adapters.get(id);
}

export function getAllAdapters(): ExportAdapter[] {
  return Array.from(adapters.values());
}

export function getAdapterList(): { id: string; adapter: ExportAdapter }[] {
  return Array.from(adapters.entries()).map(([id, adapter]) => ({ id, adapter }));
}
