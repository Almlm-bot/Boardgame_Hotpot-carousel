"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type User = { id: string; username: string; isAdmin?: boolean };

export function Lobby() {
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [roomPassword, setRoomPassword] = useState("");
  const [createPassword, setCreatePassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ user: User | null }>("/api/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null));
  }, []);

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const d = await api<{ user: User }>(path, {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      setUser(d.user);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "失败");
    } finally {
      setBusy(false);
    }
  }

  async function create() {
    setBusy(true);
    setError("");
    try {
      const d = await api<{ room: { code: string } }>("/api/rooms", {
        method: "POST",
        body: JSON.stringify({ password: createPassword || undefined }),
      });
      window.location.href = `/room/${d.room.code}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "失败");
      setBusy(false);
    }
  }

  async function join() {
    setBusy(true);
    setError("");
    try {
      const code = roomCode.trim().toUpperCase();
      await api(`/api/rooms/${code}`, {
        method: "POST",
        body: JSON.stringify({ password: roomPassword || undefined }),
      });
      window.location.href = `/room/${code}`;
    } catch (err) {
      setError(err instanceof Error ? err.message : "失败");
      setBusy(false);
    }
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-3 py-6 sm:gap-8 sm:px-4 sm:py-10">
      <header className="cream-text text-center">
        <div className="stamp bg-[#f4e6c8]/90 text-sm sm:text-base">白盒试玩</div>
        <h1 className="display mt-4 text-4xl text-[#e0b052] drop-shadow-[0_4px_0_#2a140c] sm:mt-6 sm:text-5xl">
          旋转小火锅
        </h1>
        <p className="mt-2 text-base opacity-90 sm:text-lg">自助大作战 · 2–4 人同时抢菜</p>
      </header>

      {!user ? (
        <form onSubmit={submitAuth} className="panel mx-auto w-full max-w-md">
          <div className="mb-4 flex gap-2">
            {(["login", "register"] as const).map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 rounded py-2 ${mode === m ? "bg-[#8b1e12] text-[#f4e6c8]" : "bg-black/5"}`}
              >
                {m === "login" ? "登录" : "注册"}
              </button>
            ))}
          </div>
          <label className="block text-sm">
            用户名
            <input
              className="mt-1 w-full rounded border border-[#7a4a22] bg-white px-3 py-2"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label className="mt-3 block text-sm">
            密码
            <input
              type="password"
              className="mt-1 w-full rounded border border-[#7a4a22] bg-white px-3 py-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </label>
          {error && <p className="mt-3 text-sm text-[#8b1e12]">{error}</p>}
          <button
            disabled={busy}
            className="btn-chili mt-4 w-full"
          >
            {mode === "login" ? "入座登录" : "开户注册"}
          </button>
        </form>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="panel">
            <h2 className="display text-2xl">开新桌</h2>
            <p className="mt-1 text-sm opacity-80">你好，{user.username}。4 位房间码，可选密码。</p>
            {user.isAdmin && (
              <p className="mt-2 text-sm">
                <a href="/admin" className="font-semibold underline">
                  牌库设置（管理员）
                </a>
              </p>
            )}
            <label className="mt-4 block text-sm">
              房间密码（可空）
              <input
                className="mt-1 w-full rounded border border-[#7a4a22] bg-white px-3 py-2"
                value={createPassword}
                onChange={(e) => setCreatePassword(e.target.value)}
                placeholder="不填则公开加入"
              />
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={create}
              className="btn-chili mt-4 w-full"
            >
              创建房间
            </button>
            <button type="button" onClick={logout} className="mt-3 text-sm underline">
              退出登录
            </button>
          </section>
          <section className="panel">
            <h2 className="display text-2xl">加入已有桌</h2>
            <label className="mt-4 block text-sm">
              房间码
              <input
                className="mt-1 w-full rounded border border-[#7a4a22] bg-white px-3 py-2 uppercase tracking-[0.4em]"
                value={roomCode}
                maxLength={4}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              />
            </label>
            <label className="mt-3 block text-sm">
              房间密码（如果有）
              <input
                className="mt-1 w-full rounded border border-[#7a4a22] bg-white px-3 py-2"
                value={roomPassword}
                onChange={(e) => setRoomPassword(e.target.value)}
              />
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={join}
              className="mt-4 w-full rounded bg-[#3d6b3a] py-3 font-semibold text-white"
            >
              加入
            </button>
          </section>
        </div>
      )}
      {user && error && <p className="cream-text text-center">{error}</p>}
      <p className="cream-text text-center text-sm" style={{ opacity: 0.8 }}>
        白盒：手牌全公开。30 VP 终局。本阶段无烧焦区。
      </p>
      <section className="panel mx-auto w-full max-w-4xl">
        <h2 className="display text-xl">蘸料与技能（本白盒已按锁定 GDD 编码）</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <img src="/media/sauces.png" alt="蘸料表" className="h-auto max-h-72 w-full rounded border border-[#7a4a22] object-contain md:max-h-none" />
          <img src="/media/skills.png" alt="技能表" className="h-auto max-h-72 w-full rounded border border-[#7a4a22] object-contain md:max-h-none" />
        </div>
      </section>
    </main>
  );
}
