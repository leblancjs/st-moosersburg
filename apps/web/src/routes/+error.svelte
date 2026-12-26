<script lang="ts">import { page } from '$app/state';</script>
<main class="wait"><h1>{page.status === 404 ? 'Nothing here. Just bog.' : 'The moose dropped something.'}</h1><a class="btn main" href="/home">Back to your games</a></main>
