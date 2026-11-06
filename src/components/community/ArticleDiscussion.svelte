<script lang="ts">
  import { onMount } from 'svelte';
  export let slug: string;
  type Comment = { id: string; authorId: string; username: string; body: string; createdAt: string };
  type User = { id: string; username: string; role: string };
  let comments: Comment[] = [];
  let user: User | null = null;
  let upvotes = 0;
  let commentCount = 0;
  let voted = false;
  let configured = true;
  let loading = true;
  let sending = false;
  let body = '';
  let error = '';
  let notice = '';
  async function api<T>(url: string, options?: RequestInit): Promise<T> {
    const response = await fetch(url, { credentials: 'same-origin', ...options });
    const data: unknown = await response.json();
    if (!response.ok) throw new Error((data as {error?: string}).error ?? `Request failed (${response.status}).`);
    return data as T;
  }
  async function refresh() {
    const url = `/api/posts/${encodeURIComponent(slug)}`;
    const [activity, list, auth] = await Promise.all([
      api<{configured:boolean;upvotes:number;commentCount:number;voted:boolean}>(`${url}/activity`),
      api<{comments:Comment[]}>(`${url}/comments`),
      api<{user:User|null}>(`/api/auth/me`)
    ]);
    configured = activity.configured;
    upvotes = activity.upvotes; commentCount = activity.commentCount;
    voted = activity.voted; comments = list.comments; user = auth.user;
  }
  onMount(() => { refresh().catch(() => error = 'Discussion is temporarily unavailable.').finally(() => loading = false); });
  async function vote() {
    if (!user) return;
    sending = true; error = '';
    try { await api(`/api/posts/${slug}/vote`, { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify({ voted: !voted }) }); await refresh(); }
    catch (e) { error = (e as Error).message; }
    finally { sending = false; }
  }
  async function submit() {
    sending = true; error = ''; notice = '';
    try {
      await api(`/api/posts/${slug}/comments`, {method:'POST',headers:{'content-type':'application/json'},body: JSON.stringify({body})});
      body = ''; notice = 'Comment published.'; await refresh();
    } catch (e) { error = (e as Error).message; }
    finally { sending = false; }
  }
  async function remove(id: string) {
    sending = true; error = '';
    try { await api(`/api/comments/${id}/`, {method:'DELETE'}); await refresh(); }
    catch (e) { error = (e as Error).message; }
    finally { sending = false; }
  }
</script>
{#if loading}
  <p class="entry-meta" aria-live="polite">loading discussion…</p>
{:else if !configured}
  <p class="status">Discussion is not connected yet. Add the Neon connection and apply the migrations to activate comments and votes.</p>
{:else}
  <div class="discussion-actions">
    <button class="button secondary" disabled={!user || sending} aria-pressed={voted} on:click={vote}>{voted ? '▲ upvoted' : '△ upvote'} ({upvotes})</button>
    <span class="entry-meta">{commentCount} comment{commentCount === 1 ? '' : 's'}</span>
  </div>
  {#if !user}<p class="status"><a href={`/account/?return=${encodeURIComponent(`/writing/${slug}/`)}`}>Log in</a> or <a href={`/account/register/?return=${encodeURIComponent(`/writing/${slug}/`)}`}>register</a> to join the discussion.</p>{/if}
  {#if user}
    <form on:submit|preventDefault={submit}>
      <label class="form-field" for="comment-body"><span>comment as @{user.username}</span><textarea id="comment-body" class="textarea" bind:value={body} rows="4" minlength="3" maxlength="1500" required></textarea></label>
      <button type="submit" class="button" disabled={sending || body.trim().length < 3}>publish comment →</button>
    </form>
  {/if}
  {#if error}<p class="status error" role="alert">{error}</p>{/if}
  {#if notice}<p class="status success" role="status">{notice}</p>{/if}
  <ol class="flat-list comment-list">
    {#each comments as comment (comment.id)}
      <li>
        <div class="comment-meta"><strong class="mono">@{comment.username}</strong><span class="entry-meta">{new Date(comment.createdAt).toLocaleString()}</span></div>
        <p class="comment-text">{comment.body}</p>
        {#if user && (user.id === comment.authorId || user.role === 'admin')}
          <button type="button" class="remove" disabled={sending} on:click={() => remove(comment.id)}>[ delete ]</button>
        {/if}
      </li>
    {:else}
      <li class="muted">No comments yet. Leave the first one.</li>
    {/each}
  </ol>
  {#if comments.length >= 50}<p class="entry-meta">Showing latest 50 comments. Pagination is on the roadmap.</p>{/if}
{/if}
<style>
.discussion-actions {display:flex;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1rem;}
.comment-list {margin-top:1.5rem;}
.comment-meta {display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;}
.comment-text {white-space:pre-wrap;overflow-wrap:anywhere;}
.remove {font:.75rem var(--font-ui);color:var(--color-burgundy);background:none;border:0;padding:.45rem 0;text-decoration:underline;}
</style>
