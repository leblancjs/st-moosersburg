<script lang="ts">
  import { goto } from '$app/navigation';
  import { ranking, type Tally, type View } from '@moose/game';
  import { drawPortrait, type Portrait } from '@moose/moose';
  import type { GameDetail } from '@moose/shared';
  import { api, messageOf } from './api.ts';
  import { app, count, timeLeft } from './app.svelte.ts';
  let { game, view }: { game: GameDetail; view: View } = $props();
  const order = $derived(ranking(view)), win = $derived(order[0]!), won = $derived(win === view.you), name = (i: number) => (i === view.you ? 'You' : game.seats[i]!.name.split(' ').pop()!);
  const gap = $derived(view.players[win]!.total! - view.players[view.you]!.total!);
  const ROWS: [keyof Tally, string][] = [['payday', 'Paydays'], ['nobles', 'Different nobles'], ['purse', 'Spare rubles'], ['sleeve', 'Left in sleeve']];
  let busy = $state(false);
  async function again() { busy = true; try { const { id } = await api<{ id: string }>(`/games/${game.id}/again`, {}); await goto(`/g/${id}`); } catch (e) { app.say(messageOf(e)); busy = false; } }
</script>
<main class="screen">
  <div class="maker" style="height:290px">{@html drawPortrait({ ...(game.seats[win]!.portrait as Portrait), hat: 'crown' })}</div>
  <div class="center stack"><h1>{won ? 'YOU WON. GROSS.' : `${game.seats[win]!.name.toUpperCase()} WON. UGH.`}</h1><p>{won ? 'Please be normal about it.' : gap ? `${count(gap, 'point')} ahead of you, and will mention it.` : 'Tied with you, but with more rubles. Classic.'}</p></div>
  <div class="panel"><table><thead><tr><th></th>{#each order as i (i)}<th>{name(i)}</th>{/each}</tr></thead><tbody>{#each ROWS as [k, t] (k)}<tr><th>{t}</th>{#each order as i (i)}<td>{view.players[i]!.end![k] || 0}</td>{/each}</tr>{/each}</tbody><tfoot><tr><th>Total</th>{#each order as i (i)}<td>{view.players[i]!.total}</td>{/each}</tr></tfoot></table></div>
  {#if game.nextAt}<p class="center">This table keeps going. The next game deals itself in {timeLeft(game.nextAt)}.</p>{/if}
  <div class="row push-down"><button class="btn main" disabled={busy} onclick={again}>{game.nextId ? 'Go to the next game' : 'Play again now'}</button><a class="btn" href="/home">Leave</a></div>
</main>
