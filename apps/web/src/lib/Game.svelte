<script lang="ts">
  /* Keeps one table up to date. New moves are queued and shown one at a time, so you see what happened. */
  import type { Move } from '@moose/game';
  import type { Frame, GameDetail } from '@moose/shared';
  import { tick, untrack } from 'svelte';
  import { api, ApiError, messageOf } from './api.ts';
  import { app } from './app.svelte.ts';
  import Board from './Board.svelte';
  import Lobby from './Lobby.svelte';
  import { noise } from './noise.ts';
  import Results from './Results.svelte';

  let { id }: { id: string } = $props();
  type Detail = GameDetail & { rev?: string };
  let d = $state.raw<Detail>(), view = $state.raw<GameDetail['view']>(null), playing = $state(false), moving = $state(false), err = $state('');
  let board = $state<Board>(), quietFor = 0, alive = true, asking = false;
  const queue: Frame[] = [], KEY = untrack(() => `seen-${id}`), wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  function take(n: Detail) {
    const first = !d; d = n; err = '';
    queue.push(...(first ? n.frames.slice(-6) : n.frames));
    if (!view) view = queue[0]?.view ?? n.view;
    if (queue.length) void show(); else if (!playing) view = n.view;
    localStorage.setItem(KEY, String(n.v));
  }
  async function show() {
    if (playing) return;
    playing = true;
    while (queue.length && alive) {
      const f = queue.shift()!, mine = f.happening.seat === f.view.you;
      if (!mine) await wait(app.still ? 400 : 850);
      if (!alive) return;
      board?.fly(f.happening);
      view = f.view; await tick();
      await board?.react(f.happening);
    }
    playing = false;
    if (d) view = d.view;
    if (view && !view.over && view.now === view.you && !moving) app.say('Your turn.');
  }
  async function ask() {
    if (asking || moving) return;
    asking = true; const v = d?.v;
    try {
      const n = await api<Detail | undefined>(`/games/${id}?since=${v ?? localStorage.getItem(KEY) ?? ''}&rev=${encodeURIComponent(d?.rev ?? '')}`);
      if (n && alive && d?.v === v && !moving) { take(n); quietFor = 0; } else quietFor++;
    } catch (e) { if (!d || (e instanceof ApiError && [401, 403, 404].includes(e.status))) err = messageOf(e); quietFor++; }
    asking = false;
  }
  $effect(() => {
    let timer: ReturnType<typeof setTimeout>;
    /* Ask often while things move, less when nothing has for a while. */
    const loop = async () => { if (!document.hidden) await ask(); if (alive) timer = setTimeout(loop, quietFor > 40 ? 10_000 : d?.status === 'done' ? 6000 : 2200); };
    void untrack(loop);
    return () => { alive = false; clearTimeout(timer); };
  });

  async function move(m: Move) {
    if (moving || !d) return;
    moving = true;
    try { const n = await api<Detail>(`/games/${id}/move`, { v: d.v, move: m }); if (m.do === 'buy' || m.do === 'play') noise('coin'); take(n); quietFor = 0; }
    catch (e) { app.say(messageOf(e)); moving = false; await ask(); }
    moving = false;
  }
  const act = async (what: string, body: unknown = {}) => { try { await api(`/games/${id}/${what}`, body); quietFor = 0; await ask(); return true; } catch (e) { app.say(messageOf(e)); return false; } };
</script>
<svelte:document onvisibilitychange={() => { if (!document.hidden) { quietFor = 0; void ask(); } }} />
{#if err}<main class="wait"><h1>uh oh</h1><p>{err}</p><a class="btn main" href="/home">Back to your games</a></main>
{:else if !d}<main class="wait"><p>Finding your chair…</p></main>
{:else if d.status === 'lobby'}<Lobby game={d} {act} />
{:else if view && (!view.over || playing)}<Board bind:this={board} game={d} {view} busy={playing || moving} {move} {act} />
{:else if view}<Results game={d} {view} />{/if}
