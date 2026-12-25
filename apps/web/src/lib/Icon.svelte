<script module lang="ts">
  const PATHS = {
    back: '<path d="M15 5l-7 7 7 7"/>', games: '<rect x="4" y="5" width="10" height="14" rx="2"/><path d="M17 6l3 1-3 12"/>', cards: '<path d="M3 21V5l9-2 9 2v16zM8 21v-8h8v8"/>', friends: '<circle cx="9" cy="9" r="4"/><path d="M2 20c1-4 4-5 7-5s6 1 7 5M16 5a4 4 0 0 1 0 8M19 15c2 1 3 3 3 5"/>', you: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .8-1 1.7M12 17v.1"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', dice: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>', log: '<path d="M8 6h12M8 12h12M8 18h12M4 6v.1M4 12v.1M4 18v.1"/>', plus: '<path d="M12 5v14M5 12h14"/>', bot: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V3M9 13v.1M15 13v.1M9 17h6"/>',
    'k-help': '<path d="M4 13h16M6 13c0-5 3-8 6-8s6 3 6 8M12 5V3M3 17h18"/>', 'k-estate': '<path d="M4 20V10l8-6 8 6v10zM10 20v-6h4v6"/>', 'k-court': '<path d="M4 18 3 7l5 4 4-7 4 7 5-4-1 11z"/>', 'k-promo': '<path d="M12 20V5M5 12l7-7 7 7"/>',
  };
  export type IconName = keyof typeof PATHS;
</script>
<script lang="ts">let { name }: { name: IconName } = $props();</script>
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
<svg viewBox="0 0 24 24" aria-hidden="true">{@html PATHS[name]}</svg>
