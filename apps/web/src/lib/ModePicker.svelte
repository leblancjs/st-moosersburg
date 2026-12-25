<script lang="ts">
  import type { Mode } from '@moose/game';
  let { mode = $bindable() }: { mode: Mode } = $props();
  const MODES: [Mode, string, string][] = [['paced', 'Big turns', 'Two actions each time. The game comes back to you 12 times. Best across the day.'], ['bitty', 'Small turns', 'One action each time, over and over. More tension, about 20 turns. Best when everyone is there.']];
</script>
<fieldset class="choice"><legend>Turns</legend>{#each MODES as [k, name, note] (k)}<label><input type="radio" name="mode" value={k} bind:group={mode} /><span><b>{name}</b><span class="mute">{note}</span></span></label>{/each}</fieldset>
