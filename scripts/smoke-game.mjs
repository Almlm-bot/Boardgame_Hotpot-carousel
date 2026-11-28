/** Local API smoke: register two users, play a short simultaneous round. */
const BASE = process.env.BASE || "http://127.0.0.1:3000";

async function req(path, { method = "GET", body, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const set = res.headers.get("set-cookie") || "";
  const sid = set.match(/hotpot_sid=([^;]+)/)?.[1];
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${path} ${res.status} ${json.error || ""}`);
  return { json, cookie: sid ? `hotpot_sid=${sid}` : cookie };
}

const suffix = Math.random().toString(36).slice(2, 6);
const a = await req("/api/auth/register", {
  method: "POST",
  body: { username: `甲_${suffix}`, password: "password" },
});
const b = await req("/api/auth/register", {
  method: "POST",
  body: { username: `乙_${suffix}`, password: "password" },
});
const room = await req("/api/rooms", {
  method: "POST",
  cookie: a.cookie,
  body: { password: "hot" },
});
const code = room.json.room.code;
await req(`/api/rooms/${code}`, { method: "POST", cookie: b.cookie, body: { password: "hot" } });
await req(`/api/rooms/${code}/action`, { method: "POST", cookie: a.cookie, body: { type: "start" } });
await req(`/api/rooms/${code}/action`, { method: "POST", cookie: a.cookie, body: { type: "selectPot", potId: "spicy" } });
await req(`/api/rooms/${code}/action`, { method: "POST", cookie: b.cookie, body: { type: "selectPot", potId: "spicy" } });
const g = await req(`/api/rooms/${code}`, { cookie: a.cookie });
const belt = g.json.room.belt;
const filled = belt.filter(Boolean).length;
const p0 = g.json.room.players[0];
const reachMid = [1, 2, 3];
const cell = reachMid.find((i) => belt[i]);
await req(`/api/rooms/${code}/action`, { method: "POST", cookie: a.cookie, body: { type: "take", cell } });
await req(`/api/rooms/${code}/action`, { method: "POST", cookie: a.cookie, body: { type: "ready" } });
await req(`/api/rooms/${code}/action`, { method: "POST", cookie: b.cookie, body: { type: "ready" } });
const g2 = await req(`/api/rooms/${code}`, { cookie: a.cookie });
console.log(
  JSON.stringify({
    code,
    filled,
    sauces: p0.sauces.length,
    afterTurn: g2.json.room.turn,
    potFood: g2.json.room.players[0].cells.filter(Boolean).length,
    heat: g2.json.room.players[0].cells.find(Boolean)?.heat,
    deck: g2.json.room.deckCount,
    events: g2.json.room.events.slice(-4).map((e) => e.text),
  }, null, 2),
);
