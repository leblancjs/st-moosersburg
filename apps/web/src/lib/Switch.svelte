<script lang="ts">
  let { title, note = '', checked, first = false, onchange }: { title: string; note?: string; checked: boolean; first?: boolean; onchange: (on: boolean) => void } = $props();
</script>
<label class={["toggle", { first }]}><span><b>{title}</b>{#if note}<br /><span class="mute">{note}</span>{/if}</span><input type="checkbox" role="switch" {checked} onchange={(e) => onchange(e.currentTarget.checked)} /></label>
