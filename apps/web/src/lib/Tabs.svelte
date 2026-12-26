<script lang="ts">
  import { page } from '$app/state';
  import Icon, { type IconName } from './Icon.svelte';
  const TABS: [string, IconName, string][] = [['/home', 'games', 'Games'], ['/gallery', 'cards', 'Gallery'], ['/friends', 'friends', 'Friends'], ['/you', 'you', 'You']];
</script>
<nav class="tabs" aria-label="Main">{#each TABS as [href, icon, name] (href)}<a {href} aria-current={page.url.pathname === href ? 'page' : undefined}><Icon name={icon} />{name}</a>{/each}</nav>
