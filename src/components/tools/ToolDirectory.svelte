<script lang="ts">
  import { tools, toolCategories } from '../../data/tools';
  let query = '';
  $: search = query.trim().toLowerCase();
  $: matches = tools.filter(tool => `${tool.title} ${tool.description} ${tool.category}`.toLowerCase().includes(search));
  const anchors: Record<string,string> = { 'files & media': 'files', 'cryptography': 'crypto', 'developer': 'developer' };
</script>
<label class="form-field directory-search" for="tool-query"><span class="field-label">find a tool:</span>
  <input id="tool-query" class="input" type="search" bind:value={query} placeholder="json, convert, crypto, hash…" autocomplete="off" />
</label>
<p class="entry-meta" aria-live="polite">{matches.length} tool{matches.length === 1 ? '' : 's'} found</p>
{#each toolCategories as category}
  {#if matches.some(tool => tool.category === category)}
    <section class="section" id={anchors[category]}>
      <div class="section-heading"><h2>{category}</h2></div>
      {#each matches.filter(tool => tool.category === category) as tool (tool.slug)}
        <div class="tool-row">
          <div>{#if tool.status === 'working'}<a href={`/tools/${tool.slug}/`}><strong>{tool.title}</strong></a>{:else}<strong>{tool.title}</strong>{/if}
            {#if tool.status === 'planned'} <span class="tag">[planned]</span>{/if}
            <p>{tool.description}</p>
          </div>
        </div>
      {/each}
    </section>
  {/if}
{/each}
{#if matches.length === 0}<p class="status" role="status">Nothing found. Try another keyword.</p>{/if}
