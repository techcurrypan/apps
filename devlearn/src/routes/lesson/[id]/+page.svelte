<script lang="ts">
	import { resolve } from '$app/paths';
	import FirstMission from '#lib/ai/FirstMission.svelte';
	import LearnView from '#lib/ui/learn/LearnView.svelte';
	import LearnV2 from '#lib/ui/learn2/LearnV2.svelte';
	import { isV2 } from '#lib/lesson/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>{data.title} | devlearn</title>
</svelte:head>

{#if data.lesson?.id === 'ai-001'}
	<FirstMission />
{:else}
	{#if data.lesson?.field === 'ai'}
		<p><a href={resolve('/ai')}>AI 実験室へ</a></p>
	{/if}

	<!-- 第 2 版で書いたレッスン（tier を持つ）は第 2 版の画面で開く（D-23）。第 1 版は 10-D で書き直すまで今の画面 -->
	<!-- 新しい画面のレッスン（done.ts）は組み立てた 1 枚の頁（/lesson/<id>.html）をそのまま出すので、ここには来ない（D-28） -->
	{#if data.lesson && isV2(data.lesson)}
		<LearnV2
			lesson={data.lesson}
			known={data.known}
			course={data.course}
			index={data.index}
			termLessons={data.termLessons}
		/>
	{:else if data.lesson}
		<LearnView lesson={data.lesson} known={data.known} />
	{/if}
{/if}
