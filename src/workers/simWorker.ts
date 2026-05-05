import { runSimulation } from '../engine/simulator';
import type { Project, SimResult } from '../types';

export type SimWorkerRequest = { type: 'simulate'; project: Project };
export type SimWorkerResponse = { type: 'result'; result: SimResult } | { type: 'error'; message: string };

self.onmessage = (event: MessageEvent<SimWorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'simulate') {
    try {
      const result = runSimulation(msg.project);
      const resp: SimWorkerResponse = { type: 'result', result };
      (self as unknown as Worker).postMessage(resp);
    } catch (e) {
      const resp: SimWorkerResponse = { type: 'error', message: String(e) };
      (self as unknown as Worker).postMessage(resp);
    }
  }
};

export {};
