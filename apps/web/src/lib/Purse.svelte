<script lang="ts">
  /* Rubles and prestige, always drawn the same way. */
  let { rubles, fame, plus = false, hideZero = false }: { rubles: number; fame: number; plus?: boolean; hideZero?: boolean } = $props();
</script>
{#if rubles || !hideZero}<span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff" stroke="#111" stroke-width="2.5" /><path d="M10 18V6.500h3.500a3 3 0 0 1 0 6.500H7.500M7.500 15.500H13" fill="none" stroke="#111" stroke-width="2.2" /></svg><i class="sr">Rubles</i>{plus ? '+' : ''}{rubles}</span>{/if}
{#if fame || !hideZero}<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.900z" fill="#fff" stroke="#111" stroke-width="2.4" stroke-linejoin="round" /></svg><i class="sr">Prestige</i>{plus ? '+' : ''}{fame}</span>{/if}
