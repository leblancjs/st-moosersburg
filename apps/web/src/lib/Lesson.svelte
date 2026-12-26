<script lang="ts">
  import { untrack } from 'svelte';
  import { BOTS } from '@moose/moose';
  import { app } from './app.svelte.ts';
  import Avatar from './Avatar.svelte';
  import Card from './Card.svelte';
  import type { Scene } from './lesson.ts';
  import Purse from './Purse.svelte';
  let { scenes }: { scenes: Scene[] } = $props();
  const BEAT = 1500;
  let at = $state(0), beat = $state(0), playing = $state(!app.still);
  const scene = $derived(scenes[at]!), done = $derived(beat >= scene.beats - 1), last = $derived(at === scenes.length - 1);
  function go(i: number) { at = i; beat = app.still ? scenes[i]!.beats - 1 : 0; }
  const toggle = () => { if (!playing && last && done) go(0); playing = !playing; };
  untrack(() => go(0));
  $effect(() => {
    /* Read both, so every beat and every jump restarts the clock. */ void at; void beat;
    if (!playing || document.hidden) return;
    /* On the last beat, leave enough time to finish reading. */
    const wait = !done ? BEAT : Math.max(2200, scene.text.length * 55 - scene.beats * BEAT);
    const t = setTimeout(() => { if (!done) beat++; else if (!last) go(at + 1); else playing = false; }, wait);
    return () => clearTimeout(t);
  });
</script>
<svelte:document onvisibilitychange={() => { if (document.hidden) playing = false; }} />
<section class="lesson" aria-roledescription="cartoon" aria-label="How to play">
  <div class="stage" aria-hidden="true">
    {#key at}{#each scene.cast as a (a.id)}{const p = $derived(a.at(beat))}{const words = $derived(typeof a.say === 'function' ? a.say(beat) : a.say)}
      <div class={['actor', a.kind, { gone: p.gone, dim: p.dim }]} style="left:{p.x}%;top:{p.y}px;transform:translate(-50%,-50%) rotate({p.r ?? 0}deg) scale({p.s ?? 1})">
        {#if a.card}<div class="mini"><Card id={a.card} cost={a.cost?.(beat)} /></div>
        {:else if a.moose !== undefined}<Avatar portrait={BOTS[a.moose]!.portrait} />
        {:else if a.back}<div class="back">?</div>
        {:else if a.hand}<svg viewBox="0 0 40 48" width="44"><path d="M15 26V7c0-5 7-5 7 0v14l9 2c5 1 6 4 5 9l-2 12H17L6 31c-3-5 3-7 6-4z" fill="#fff" stroke="#111" stroke-width="3" stroke-linejoin="round" /></svg>
        {:else if a.purse}{const [r, f] = $derived(a.purse(beat))}<span class="nums wallet"><Purse rubles={r} fame={f} /></span>
        {:else}{words}{/if}
      </div>
    {/each}{/key}
  </div>
  <div class="caption" aria-live={playing ? 'off' : 'polite'}><h2>{scene.title}</h2><p>{scene.text}</p></div>
  <div class="stops">{#each scenes as s, i (s.title)}<button aria-label="{i + 1}. {s.title}" aria-current={i === at ? 'step' : undefined} onclick={() => go(i)}><i class={{ seen: i < at }}></i></button>{/each}</div>
  <div class="row"><button class="btn small" disabled={!at} onclick={() => go(at - 1)}>Back</button><button class="btn small" onclick={toggle}>{playing ? 'Pause' : last && done ? 'Again' : 'Play'}</button><button class="btn small main" disabled={last} onclick={() => go(at + 1)}>Next</button></div>
</section>
