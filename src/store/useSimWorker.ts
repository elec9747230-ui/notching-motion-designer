import { useEffect, useRef } from 'react';
import { useAppStore } from './appStore';
import type { SimWorkerRequest, SimWorkerResponse } from '../workers/simWorker';

export function useSimWorker(): void {
  const project = useAppStore((s) => s.project);
  const setResult = useAppStore((s) => s.setResult);
  const workerRef = useRef<Worker | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    workerRef.current = new Worker(new URL('../workers/simWorker.ts', import.meta.url), { type: 'module' });
    workerRef.current.onmessage = (e: MessageEvent<SimWorkerResponse>) => {
      if (e.data.type === 'result') setResult(e.data.result);
    };
    return () => { workerRef.current?.terminate(); };
  }, [setResult]);

  useEffect(() => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      const req: SimWorkerRequest = { type: 'simulate', project };
      workerRef.current?.postMessage(req);
    }, 100);
    return () => { if (timerRef.current !== null) window.clearTimeout(timerRef.current); };
  }, [project]);
}
