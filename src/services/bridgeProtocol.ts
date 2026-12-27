export interface BridgeEnvelope {
  protocol: 'dijital-evren.bridge';
  version: 1;
  appId: string;
  requestId: string;
  exportedAt: string;
  records: Array<{ id: string; type: string; title: string; privacy: 'general' | 'personal' | 'education' | 'worship'; data: Record<string, unknown> }>;
}
