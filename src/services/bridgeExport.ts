import type { BridgeEnvelope } from './bridgeProtocol';

const EXPORT_KEYS = [
  'amp_playlists_v1',
  'amp_fav_tracks_v1',
  'amp_fav_artists_v1',
  'amp_fav_surahs_v1',
  'amp_fav_reciters_v1',
  'amp_recent_v1',
  'amp_resume_v1',
  'amp_categories_v2',
  'amp_reciter_v1',
] as const;

function safeValue(value: unknown, depth = 0): unknown {
  if (depth > 8) return null;
  if (Array.isArray(value)) return value.slice(0, 3000).map((item) => safeValue(item, depth + 1));
  if (!value || typeof value !== 'object') return typeof value === 'string' ? value.slice(0, 12000) : value;
  const output: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>).slice(0, 300)) {
    if (/(password|passwd|secret|token|authorization|api[_-]?key|access[_-]?key|private[_-]?key|refresh[_-]?token)/i.test(key)) continue;
    output[key] = safeValue(child, depth + 1);
  }
  return output;
}

export function buildAutoMusicBridgeEnvelope(storage: Pick<Storage, 'getItem'>, now = new Date()): BridgeEnvelope {
  const records: BridgeEnvelope['records'] = [];
  for (const key of EXPORT_KEYS) {
    const raw = storage.getItem(key);
    if (!raw) continue;
    let data: unknown;
    try { data = safeValue(JSON.parse(raw)); } catch { continue; }
    if (data == null) continue;
    records.push({
      id: key.replace(/[^a-z0-9._:-]/gi, '-'),
      type: 'preference_or_collection',
      title: key.replace(/^amp_/, '').replace(/_v\d+$/, '').replace(/_/g, ' '),
      privacy: 'personal',
      data: { storageKey: key, value: data as Record<string, unknown> },
    });
  }
  if (!records.length) throw new Error('Aktarılabilecek çalma listesi veya kişisel kayıt bulunamadı.');
  const envelope: BridgeEnvelope = {
    protocol: 'dijital-evren.bridge',
    version: 1,
    appId: 'automusicpro',
    requestId: 'automusic-' + now.getTime().toString(36),
    exportedAt: now.toISOString(),
    records,
  };
  if (new TextEncoder().encode(JSON.stringify(envelope)).byteLength > 5 * 1024 * 1024) {
    throw new Error('Aktarım dosyası 5 MB sınırını aşıyor. Daha küçük bir yedek oluşturun.');
  }
  return envelope;
}
