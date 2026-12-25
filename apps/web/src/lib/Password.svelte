<script lang="ts">
  let { label, value = $bindable(), fresh = false }: { label: string; value: string; /** A new password, so the phone offers to make one up. */ fresh?: boolean } = $props();
  let shown = $state(false);
</script>
<div class="f"><label><span>{label}</span><input type={shown ? 'text' : 'password'} autocomplete={fresh ? 'new-password' : 'current-password'} autocapitalize="none" spellcheck="false" bind:value /></label><button type="button" class="link" aria-pressed={shown} onclick={() => (shown = !shown)}>{shown ? 'Hide it' : 'Show it'}</button></div>
