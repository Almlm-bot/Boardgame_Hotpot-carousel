"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { defaultDeckCounts } from "@/lib/game/decks";
import type { DeckCounts } from "@/lib/game/types";

type CatalogRow = {
  id: string;
  name: string;
  group: string;
  kind: "food" | "sauce" | "skill";
};

function countsOf(kind: CatalogRow["kind"], decks: DeckCounts): Record<string, number> {
  if (kind === "food") return decks.foods;
  if (kind === "sauce") return decks.sauces;
  return decks.skills;
}

export function AdminDeck() {
  const [decks, setDecks] = useState<DeckCounts>(defaultDeckCounts());
  const [catalog, setCatalog] = useState<CatalogRow[]>([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    api<{ decks: DeckCounts; catalog: CatalogRow[] }>("/api/admin/decks")
      .then((d) => {
        setDecks(d.decks);
        setCatalog(d.catalog);
        setAllowed(true);
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "无法打开牌库设置";
        if (msg.includes("登录") || msg.includes("管理员")) {
          window.location.replace("/");
          return;
        }
        setError(msg);
      });
  }, []);

  const groups = useMemo(() => {
    const map = new Map<string, CatalogRow[]>();
    for (const row of catalog) {
      const list = map.get(row.group) ?? [];
      list.push(row);
      map.set(row.group, list);
    }
    return [...map.entries()];
  }, [catalog]);

  function setCount(kind: CatalogRow["kind"], id: string, value: number) {
    const n = Math.max(0, Math.min(12, Math.floor(value) || 0));
    setDecks((prev) => {
      const next = {
        foods: { ...prev.foods },
        sauces: { ...prev.sauces },
        skills: { ...prev.skills },
      };
      countsOf(kind, next)[id] = n;
      return next;
    });
    setSaved("");
  }

  async function save() {
    setBusy(true);
    setError("");
    setSaved("");
    try {
      const d = await api<{ decks: DeckCounts }>("/api/admin/decks", {
        method: "PUT",
        body: JSON.stringify({ decks }),
      });
      setDecks(d.decks);
      setSaved("已保存。之后新开的房间会用这套牌库，进行中的桌子不变。");
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setBusy(false);
    }
  }

  if (!allowed) {
    return (
      <p className="p-10 text-center text-[#f4e6c8]">
        {error || "正在确认管理员权限…"}
      </p>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-3 py-4 pb-28 text-[#2a140c] sm:px-4 sm:py-8">
      <header className="cream-text mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="display text-3xl text-[#e0b052]">牌库设置</h1>
          <p className="mt-1 text-sm opacity-80">份数为 0 则不进牌库。只影响新房间。</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/" className="text-sm underline">
            回大厅
          </a>
          <button
            type="button"
            className="rounded bg-black/20 px-3 py-2 text-sm"
            onClick={() => {
              setDecks(defaultDeckCounts());
              setSaved("");
            }}
          >
            恢复默认
          </button>
          <button type="button" disabled={busy} className="btn-chili" onClick={save}>
            {busy ? "保存中…" : "保存牌库"}
          </button>
        </div>
      </header>
      {error && <p className="mb-3 rounded bg-[#f4e6c8] px-3 py-2 text-sm text-[#8b1e12]">{error}</p>}
      {saved && <p className="mb-3 rounded bg-[#e8f0e4] px-3 py-2 text-sm text-[#3d6b3a]">{saved}</p>}
      <div className="space-y-4">
        {groups.map(([group, rows]) => (
          <section key={group} className="panel">
            <h2 className="display text-xl">{group}</h2>
            <ul className="mt-3 divide-y divide-[#7a4a22]/20">
              {rows.map((row) => {
                const count = countsOf(row.kind, decks)[row.id] ?? 0;
                return (
                  <li key={row.id} className="flex items-center gap-3 py-2">
                    <label className="flex min-w-0 flex-1 items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-5 w-5 shrink-0"
                        checked={count > 0}
                        onChange={(e) => setCount(row.kind, row.id, e.target.checked ? Math.max(1, count) : 0)}
                      />
                      <span className="min-w-0 text-sm leading-snug">{row.name}</span>
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={12}
                      inputMode="numeric"
                      className="w-16 shrink-0 rounded border border-[#7a4a22] bg-white px-2 py-2 text-center"
                      value={count}
                      onChange={(e) => setCount(row.kind, row.id, Number(e.target.value))}
                      aria-label={`${row.name} 份数`}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <div className="sticky-actions md:!static md:!mt-6 md:!flex md:!justify-end md:!bg-transparent md:!p-0 md:!border-0">
        <button
          type="button"
          className="rounded bg-black/20 px-3 py-2 text-sm text-[#f4e6c8] md:text-[#2a140c]"
          onClick={() => {
            setDecks(defaultDeckCounts());
            setSaved("");
          }}
        >
          恢复默认
        </button>
        <button type="button" disabled={busy} className="btn-chili" onClick={save}>
          {busy ? "保存中…" : "保存牌库"}
        </button>
      </div>
    </main>
  );
}
