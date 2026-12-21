// functions/api/state.js
const STATE_KEY = 'discgolf_state_v1';

const defaultState = {
  eventName: 'ディスクゴルフ大会',
  totalHoles: 18,
  showHalfRanking: true,
  departments: ['男子', '女子', '1年生'],
  groups: [
    // 例: { id: 'g1', name: 'A班', startHole: 1, session: '午前(11:00)' }
  ],
  players: [
    // 例: { id: 'p1', name: '山田', groupId: 'g1', department: '男子', scores: { "1": 3 } }
  ],
  updatedAt: new Date().toISOString()
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestGet({ env }) {
  try {
    if (!env.DISCGOLF_KV) {
      return jsonResponse({ error: 'KV binding DISCGOLF_KV not found' }, 503);
    }
    const raw = await env.DISCGOLF_KV.get(STATE_KEY);
    if (!raw) {
      return jsonResponse(defaultState);
    }
    return new Response(raw, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  } catch (err) {
    return jsonResponse({ error: String(err) }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.DISCGOLF_KV) {
      return jsonResponse({ error: 'KV binding DISCGOLF_KV not found' }, 503);
    }
    const body = await request.json();

    // 簡易バリデーション
    if (!body || typeof body !== 'object') {
      return jsonResponse({ error: 'Invalid JSON payload' }, 400);
    }

    // 既存データとマージして上書き事故を防ぐ（partial update対応）
    const existingRaw = await env.DISCGOLF_KV.get(STATE_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : { ...defaultState };

    const next = {
      ...existing,
      ...body,
      updatedAt: new Date().toISOString()
    };

    await env.DISCGOLF_KV.put(STATE_KEY, JSON.stringify(next));
    return jsonResponse({ ok: true, state: next });
  } catch (err) {
    return jsonResponse({ error: String(err) }, 500);
  }
}