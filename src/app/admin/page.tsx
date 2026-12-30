"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { BatchImport } from "@/components/admin/BatchImport";
import { MetricsPanel } from "@/components/admin/MetricsPanel";
import { FlagsPanel } from "@/components/admin/FlagsPanel";
import { MathText } from "@/components/drill/MathText";
import { getSupabase } from "@/lib/supabase/client";

type Tab = "metrics" | "questions" | "flags" | "import" | "users" | "notices" | "badges";

interface ProfileRow {
  id: string;
  display_name: string | null;
  xp: number;
  tokens: number;
  level: number;
  total_answered: number;
  total_correct: number;
  current_streak: number;
  is_admin: boolean;
  is_banned: boolean;
}

interface NoticeRow {
  id: string;
  title: string;
  body: string;
  tone: "info" | "warn" | "success";
  active: boolean;
  created_at: string;
}

interface BadgeRow {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
}

interface UserBadgeRow {
  user_id: string;
  badge_id: string;
}

interface QuestionRow {
  id: string;
  domain: string;
  skill: string;
  difficulty: "Easy" | "Medium" | "Hard";
  question_type: "mcq" | "spr";
  stem: string;
  choices: Record<string, string>;
  answer: string;
  explanation: string;
  desmos_tip: string;
  watch_out: string;
  active: boolean;
}

const DOMAINS = [
  "Algebra",
  "Advanced Math",
  "Geometry and Trigonometry",
  "Problem-Solving and Data Analysis",
] as const;

const EMPTY_Q: QuestionRow = {
  id: "",
  domain: "Algebra",
  skill: "Linear equations",
  difficulty: "Medium",
  question_type: "mcq",
  stem: "",
  choices: { A: "", B: "", C: "", D: "" },
  answer: "A",
  explanation: "",
  desmos_tip: "",
  watch_out: "",
  active: true,
};

export default function AdminPage() {
  const [status, setStatus] = useState<"loading" | "denied" | "ready">("loading");
  const [tab, setTab] = useState<Tab>("questions");
  const [msg, setMsg] = useState<string>("");

  const [users, setUsers] = useState<ProfileRow[]>([]);
  const [notices, setNotices] = useState<NoticeRow[]>([]);
  const [badges, setBadges] = useState<BadgeRow[]>([]);
  const [userBadges, setUserBadges] = useState<UserBadgeRow[]>([]);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);

  const [qForm, setQForm] = useState<QuestionRow>(EMPTY_Q);
  const [editingQ, setEditingQ] = useState(false);
  const [search, setSearch] = useState("");

  const [nTitle, setNTitle] = useState("");
  const [nBody, setNBody] = useState("");
  const [nTone, setNTone] = useState<"info" | "warn" | "success">("info");

  const [bId, setBId] = useState("");
  const [bName, setBName] = useState("");
  const [bDesc, setBDesc] = useState("");
  const [bIcon, setBIcon] = useState("🏅");
  const [bColor, setBColor] = useState("#22c55e");

  const [grantBadgeId, setGrantBadgeId] = useState<Record<string, string>>({});

  const flash = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(""), 3500);
  };

  const loadAll = useCallback(async () => {
    const sb = getSupabase();
    if (!sb) {
      setStatus("denied");
      return;
    }
    const { data: auth } = await sb.auth.getUser();
    if (!auth.user) {
      setStatus("denied");
      return;
    }
    const { data: me } = await sb
      .from("split_profiles")
      .select("is_admin")
      .eq("id", auth.user.id)
      .single();

    if (!me?.is_admin) {
      setStatus("denied");
      return;
    }

    const [uRes, nRes, bRes, ubRes, qRes] = await Promise.all([
      sb.from("split_profiles").select("*").order("xp", { ascending: false }),
      sb.from("split_notices").select("*").order("created_at", { ascending: false }),
      sb.from("split_badges").select("*").order("created_at", { ascending: true }),
      sb.from("split_user_badges").select("user_id, badge_id"),
      // the API returns at most 1000 rows per request, so read in pages
      (async () => {
        const all: QuestionRow[] = [];
        for (let from = 0; ; from += 1000) {
          const { data, error } = await sb.from("split_questions").select("*").order("id", { ascending: true }).range(from, from + 999);
          if (error) return { data: all };
          all.push(...(data as QuestionRow[]));
          if (data.length < 1000) return { data: all };
        }
      })(),
    ]);

    setUsers((uRes.data as ProfileRow[]) ?? []);
    setNotices((nRes.data as NoticeRow[]) ?? []);
    setBadges((bRes.data as BadgeRow[]) ?? []);
    setUserBadges((ubRes.data as UserBadgeRow[]) ?? []);
    setQuestions((qRes.data as QuestionRow[]) ?? []);
    setStatus("ready");
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // --- Questions ---
  const saveQuestion = async () => {
    const sb = getSupabase();
    if (!sb) return;
    const id = qForm.id.trim();
    if (!id || !qForm.stem.trim() || !qForm.answer.trim()) {
      flash("id, stem, and answer are required.");
      return;
    }
    const payload = {
      id,
      domain: qForm.domain,
      skill: qForm.skill.trim() || "General",
      difficulty: qForm.difficulty,
      question_type: qForm.question_type,
      stem: qForm.stem,
      choices: qForm.question_type === "mcq" ? qForm.choices : {},
      answer: qForm.answer.trim(),
      explanation: qForm.explanation,
      desmos_tip: qForm.desmos_tip,
      watch_out: qForm.watch_out,
      active: qForm.active,
      updated_at: new Date().toISOString(),
    };
    const { error } = await sb.from("split_questions").upsert(payload, { onConflict: "id" });
    if (error) return flash(error.message);
    flash(`Saved ${id}`);
    setQForm(EMPTY_Q);
    setEditingQ(false);
    await loadAll();
  };

  const toggleQuestion = async (q: QuestionRow) => {
    const sb = getSupabase();
    if (!sb) return;
    const { error } = await sb
      .from("split_questions")
      .update({ active: !q.active, updated_at: new Date().toISOString() })
      .eq("id", q.id);
    if (error) return flash(error.message);
    await loadAll();
  };

  const deleteQuestion = async (id: string) => {
    const sb = getSupabase();
    if (!sb) return;
    const { error } = await sb.from("split_questions").delete().eq("id", id);
    if (error) return flash(error.message);
    flash(`Deleted ${id}`);
    await loadAll();
  };

  // --- Users ---
  const updateUser = async (id: string, patch: Partial<ProfileRow>) => {
    const sb = getSupabase();
    if (!sb) return;
    const { error } = await sb.from("split_profiles").update(patch).eq("id", id);
    if (error) return flash(error.message);
    flash("Updated user");
    await loadAll();
  };

  const grantBadge = async (userId: string) => {
    const badgeId = grantBadgeId[userId] || badges[0]?.id;
    if (!badgeId) return;
    const sb = getSupabase();
    if (!sb) return;
    const { error } = await sb
      .from("split_user_badges")
      .upsert({ user_id: userId, badge_id: badgeId }, { onConflict: "user_id,badge_id" });
    if (error) return flash(error.message);
    flash(`Granted ${badgeId}`);
    await loadAll();
  };

  const revokeBadge = async (userId: string, badgeId: string) => {
    const sb = getSupabase();
    if (!sb) return;
    const { error } = await sb
      .from("split_user_badges")
      .delete()
      .eq("user_id", userId)
      .eq("badge_id", badgeId);
    if (error) return flash(error.message);
    await loadAll();
  };

  // --- Notices ---
  const createNotice = async () => {
    const sb = getSupabase();
    if (!sb || !nTitle.trim() || !nBody.trim()) return;
    const { error } = await sb
      .from("split_notices")
      .insert({ title: nTitle.trim(), body: nBody.trim(), tone: nTone, active: true });
    if (error) return flash(error.message);
    setNTitle("");
    setNBody("");
    flash("Notice published");
    await loadAll();
  };

  const toggleNotice = async (n: NoticeRow) => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("split_notices").update({ active: !n.active }).eq("id", n.id);
    await loadAll();
  };

  const deleteNotice = async (id: string) => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("split_notices").delete().eq("id", id);
    await loadAll();
  };

  // --- Badges ---
  const createBadge = async () => {
    const sb = getSupabase();
    const id = bId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
    if (!sb || !id || !bName.trim()) {
      flash("badge id and name are required.");
      return;
    }
    const { error } = await sb.from("split_badges").upsert(
      { id, name: bName.trim(), description: bDesc.trim(), icon: bIcon.trim() || "🏅", color: bColor },
      { onConflict: "id" }
    );
    if (error) return flash(error.message);
    setBId("");
    setBName("");
    setBDesc("");
    flash(`Saved badge ${id}`);
    await loadAll();
  };

  const deleteBadge = async (id: string) => {
    const sb = getSupabase();
    if (!sb) return;
    const { error } = await sb.from("split_badges").delete().eq("id", id);
    if (error) return flash(error.message);
    await loadAll();
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-5xl px-4 py-16 text-sm opacity-60">checking admin access…</main>
      </div>
    );
  }

  if (status === "denied") {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-md px-4 py-20 text-center">
          <h1 className="text-xl font-semibold">403 — admin only</h1>
          <p className="mt-2 text-sm opacity-60">
            this account does not have admin permission on split.
          </p>
          <Link href="/" className="mt-6 inline-block rounded border px-4 py-2 text-sm">
            back to drill
          </Link>
        </main>
      </div>
    );
  }

  const inputCls =
    "w-full rounded border border-white/15 bg-black/20 px-3 py-1.5 text-sm outline-none focus:border-emerald-400";

  return (
    <div className="min-h-screen pb-16">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">admin</h1>
            <p className="text-xs opacity-60">
              {questions.length} questions · {users.length} users · {notices.filter((n) => n.active).length} active notices · {badges.length} badges
            </p>
          </div>
          {msg && <span className="rounded bg-emerald-500/20 px-3 py-1 text-xs text-emerald-300">{msg}</span>}
        </div>

        <div className="mt-6 flex gap-2 border-b border-white/10 pb-2">
          {(["metrics", "questions", "flags", "import", "users", "notices", "badges"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded px-3 py-1.5 text-sm transition ${
                tab === t ? "bg-emerald-500/20 text-emerald-300" : "opacity-60 hover:opacity-100"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "metrics" && <MetricsPanel />}
        {tab === "flags" && (
          <FlagsPanel
            stems={new Map(questions.map((q) => [q.id, q.stem]))}
            onEdit={(id) => {
              const q = questions.find((x) => x.id === id);
              if (!q) return;
              setQForm(q);
              setEditingQ(true);
              setTab("questions");
            }}
          />
        )}
        {tab === "import" && <BatchImport existing={questions} onDone={() => void loadAll()} />}

        {tab === "questions" && (
          <section className="mt-6 space-y-6">
            <div className="rounded-lg border border-white/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium">{editingQ ? `edit ${qForm.id}` : "new question"}</h2>
                {editingQ && (
                  <button
                    onClick={() => {
                      setQForm(EMPTY_Q);
                      setEditingQ(false);
                    }}
                    className="text-xs opacity-60 hover:opacity-100"
                  >
                    cancel edit
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <input
                  className={inputCls}
                  placeholder="unique id (e.g. alg-001)"
                  value={qForm.id}
                  disabled={editingQ}
                  onChange={(e) => setQForm({ ...qForm, id: e.target.value })}
                />
                <select
                  className={inputCls}
                  value={qForm.domain}
                  onChange={(e) => setQForm({ ...qForm, domain: e.target.value })}
                >
                  {DOMAINS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                <select
                  className={inputCls}
                  value={qForm.difficulty}
                  onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value as QuestionRow["difficulty"] })}
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
                <select
                  className={inputCls}
                  value={qForm.question_type}
                  onChange={(e) => setQForm({ ...qForm, question_type: e.target.value as "mcq" | "spr" })}
                >
                  <option value="mcq">mcq</option>
                  <option value="spr">spr</option>
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputCls}
                  placeholder="skill / subtopic"
                  value={qForm.skill}
                  onChange={(e) => setQForm({ ...qForm, skill: e.target.value })}
                />
                <input
                  className={inputCls}
                  placeholder={qForm.question_type === "mcq" ? "answer (A, B, C, or D)" : "answer (e.g. 7/4)"}
                  value={qForm.answer}
                  onChange={(e) => setQForm({ ...qForm, answer: e.target.value })}
                />
              </div>
              <textarea
                className={inputCls}
                rows={3}
                placeholder="stem (use $...$ for KaTeX, e.g. Solve $x^2 - 4 = 0$)"
                value={qForm.stem}
                onChange={(e) => setQForm({ ...qForm, stem: e.target.value })}
              />
              {qForm.stem && (
                <div className="rounded border border-white/10 bg-black/20 px-3 py-2 text-sm">
                  <div className="mb-1 text-[10px] uppercase tracking-wider opacity-50">preview</div>
                  <MathText text={qForm.stem} />
                </div>
              )}
              {qForm.question_type === "mcq" && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {(["A", "B", "C", "D"] as const).map((k) => (
                    <input
                      key={k}
                      className={inputCls}
                      placeholder={`choice ${k}`}
                      value={qForm.choices[k] ?? ""}
                      onChange={(e) =>
                        setQForm({ ...qForm, choices: { ...qForm.choices, [k]: e.target.value } })
                      }
                    />
                  ))}
                </div>
              )}
              <textarea
                className={inputCls}
                rows={2}
                placeholder="explanation (optional)"
                value={qForm.explanation}
                onChange={(e) => setQForm({ ...qForm, explanation: e.target.value })}
              />
              <button
                onClick={() => void saveQuestion()}
                className="rounded bg-emerald-500 px-4 py-1.5 text-sm font-medium text-black hover:bg-emerald-400"
              >
                {editingQ ? "update question" : "add question"}
              </button>
            </div>

            <div className="space-y-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="search id or text (first 50 shown)"
                className="w-full rounded border border-white/10 bg-black/30 px-3 py-1.5 text-sm"
              />
              {questions
                .filter((q) => (q.id + " " + q.stem).toLowerCase().includes(search.toLowerCase()))
                .slice(0, 50)
                .map((q) => (
                <div
                  key={q.id}
                  className={`flex flex-wrap items-start justify-between gap-3 rounded border border-white/10 p-3 text-sm ${
                    q.active ? "" : "opacity-50"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs opacity-60">
                      <code className="text-emerald-300">{q.id}</code> · {q.domain} · {q.skill} · {q.difficulty} · {q.question_type}
                    </div>
                    <div className="mt-1 truncate">
                      <MathText text={q.stem} />
                    </div>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => {
                        setQForm({
                          ...q,
                          choices: q.choices && Object.keys(q.choices).length ? q.choices : { A: "", B: "", C: "", D: "" },
                        });
                        setEditingQ(true);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="rounded border border-white/15 px-2 py-1 hover:bg-white/10"
                    >
                      edit
                    </button>
                    <button
                      onClick={() => void toggleQuestion(q)}
                      className="rounded border border-white/15 px-2 py-1 hover:bg-white/10"
                    >
                      {q.active ? "hide" : "show"}
                    </button>
                    <button
                      onClick={() => void deleteQuestion(q.id)}
                      className="rounded border border-red-400/30 px-2 py-1 text-red-300 hover:bg-red-500/10"
                    >
                      del
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "users" && (
          <section className="mt-6 space-y-2">
            {users.map((u) => {
              const owned = userBadges
                .filter((ub) => ub.user_id === u.id)
                .map((ub) => badges.find((b) => b.id === ub.badge_id))
                .filter((b): b is BadgeRow => Boolean(b));
              return (
                <div key={u.id} className="rounded border border-white/10 p-3 text-sm space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-medium">{u.display_name || "anon"}</span>{" "}
                      {u.is_admin && <span className="ml-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">admin</span>}
                      {u.is_banned && <span className="ml-1 rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] text-red-300">banned</span>}
                      <div className="text-xs opacity-60">
                        lv {u.level} · {u.xp} xp · {u.tokens} tokens · {u.total_correct}/{u.total_answered} · streak {u.current_streak}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button
                        onClick={() => void updateUser(u.id, { xp: u.xp + 100 })}
                        className="rounded border border-white/15 px-2 py-1 hover:bg-white/10"
                      >
                        +100 xp
                      </button>
                      <button
                        onClick={() => void updateUser(u.id, { tokens: u.tokens + 50 })}
                        className="rounded border border-white/15 px-2 py-1 hover:bg-white/10"
                      >
                        +50 tok
                      </button>
                      <button
                        onClick={() => void updateUser(u.id, { is_banned: !u.is_banned })}
                        className="rounded border border-red-400/30 px-2 py-1 text-red-300 hover:bg-red-500/10"
                      >
                        {u.is_banned ? "unban" : "ban"}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {owned.map((b) => (
                      <button
                        key={b.id}
                        title="click to revoke"
                        onClick={() => void revokeBadge(u.id, b.id)}
                        className="rounded-full border border-white/15 px-2 py-0.5"
                        style={{ borderColor: b.color }}
                      >
                        {b.icon} {b.name} ×
                      </button>
                    ))}
                    {badges.length > 0 && (
                      <div className="flex items-center gap-1">
                        <select
                          className="rounded border border-white/15 bg-black/20 px-2 py-0.5 text-xs"
                          value={grantBadgeId[u.id] || badges[0].id}
                          onChange={(e) => setGrantBadgeId({ ...grantBadgeId, [u.id]: e.target.value })}
                        >
                          {badges.map((b) => (
                            <option key={b.id} value={b.id}>{b.icon} {b.name}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => void grantBadge(u.id)}
                          className="rounded bg-white/10 px-2 py-0.5 hover:bg-white/20"
                        >
                          give
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {tab === "notices" && (
          <section className="mt-6 space-y-6">
            <div className="rounded-lg border border-white/10 p-4 space-y-3">
              <h2 className="text-sm font-medium">new notice</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  className={`${inputCls} sm:col-span-2`}
                  placeholder="title"
                  value={nTitle}
                  onChange={(e) => setNTitle(e.target.value)}
                />
                <select
                  className={inputCls}
                  value={nTone}
                  onChange={(e) => setNTone(e.target.value as NoticeRow["tone"])}
                >
                  <option value="info">info</option>
                  <option value="success">success</option>
                  <option value="warn">warn</option>
                </select>
              </div>
              <textarea
                className={inputCls}
                rows={2}
                placeholder="message shown to all users"
                value={nBody}
                onChange={(e) => setNBody(e.target.value)}
              />
              <button
                onClick={() => void createNotice()}
                className="rounded bg-emerald-500 px-4 py-1.5 text-sm font-medium text-black hover:bg-emerald-400"
              >
                publish notice
              </button>
            </div>
            <div className="space-y-2">
              {notices.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-3 rounded border border-white/10 p-3 text-sm ${
                    n.active ? "" : "opacity-50"
                  }`}
                >
                  <div>
                    <div className="font-medium">
                      [{n.tone}] {n.title}
                    </div>
                    <p className="text-xs opacity-70">{n.body}</p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() => void toggleNotice(n)}
                      className="rounded border border-white/15 px-2 py-1 hover:bg-white/10"
                    >
                      {n.active ? "disable" : "enable"}
                    </button>
                    <button
                      onClick={() => void deleteNotice(n.id)}
                      className="rounded border border-red-400/30 px-2 py-1 text-red-300 hover:bg-red-500/10"
                    >
                      del
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === "badges" && (
          <section className="mt-6 space-y-6">
            <div className="rounded-lg border border-white/10 p-4 space-y-3">
              <h2 className="text-sm font-medium">create badge</h2>
              <div className="grid gap-3 sm:grid-cols-4">
                <input className={inputCls} placeholder="slug (e.g. speed-demon)" value={bId} onChange={(e) => setBId(e.target.value)} />
                <input className={inputCls} placeholder="name" value={bName} onChange={(e) => setBName(e.target.value)} />
                <input className={inputCls} placeholder="icon (emoji)" value={bIcon} onChange={(e) => setBIcon(e.target.value)} />
                <input className={inputCls} type="color" value={bColor} onChange={(e) => setBColor(e.target.value)} />
              </div>
              <input className={inputCls} placeholder="description" value={bDesc} onChange={(e) => setBDesc(e.target.value)} />
              <button
                onClick={() => void createBadge()}
                className="rounded bg-emerald-500 px-4 py-1.5 text-sm font-medium text-black hover:bg-emerald-400"
              >
                save badge
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {badges.map((b) => (
                <div key={b.id} className="flex items-center justify-between rounded border border-white/10 p-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{b.icon}</span>
                    <div>
                      <div className="font-medium" style={{ color: b.color }}>{b.name}</div>
                      <div className="text-xs opacity-60"><code>{b.id}</code> · {b.description}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => void deleteBadge(b.id)}
                    className="rounded border border-red-400/30 px-2 py-1 text-xs text-red-300 hover:bg-red-500/10"
                  >
                    del
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
