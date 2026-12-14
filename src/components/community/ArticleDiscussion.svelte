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
  let reportCommentId: string | null = null;
  let reportReason = 'spam';
  let reportDetails = '';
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
  async function submitReport(id: string) {
    sending = true; error = ''; notice = '';
    try {
      await api(`/api/comments/${encodeURIComponent(id)}/report`, {
        method: 'POST',
        headers: {'content-type':'application/json'},
        body: JSON.stringify({ reason: reportReason, details: reportDetails })
      });
      reportCommentId = null; reportDetails = ''; reportReason = 'spam';
      notice = 'Report received. Thank you.';
    } catch (e) { error = (e as Error).message; }
    finally { sending = false; }
  }
</script>
{#if loading}
  <p class="entry-meta" aria-live="polite">loading discussion…</p>
{:else if !configured}
  <p class="status">Discussion is not connected yet. Add the Neon connection and apply the migrations to activate comments and votes.</p>
{:else}
  <div class="discussion-actions">
    <button class="button secondary" disabled={!user || user.role === 'banned' || sending} aria-pressed={voted} on:click={vote}>{voted ? '▲ upvoted' : '△ upvote'} ({upvotes})</button>
    <span class="entry-meta">{commentCount} comment{commentCount === 1 ? '' : 's'}</span>
  </div>
  {#if !user}<p class="status"><a href={`/account/?return=${encodeURIComponent(`/writing/${slug}/`)}`}>Log in</a> or <a href={`/account/register/?return=${encodeURIComponent(`/writing/${slug}/`)}`}>register</a> to join the discussion.</p>{/if}
  {#if user?.role === 'banned'}<p class="status">This account cannot participate in the discussion.</p>{/if}
  {#if user && user.role !== 'banned'}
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
        {#if reportCommentId === comment.id}
          <form class="report-form" on:submit|preventDefault={() => submitReport(comment.id)}>
            <label class="form-field"><span>reason</span><select class="input" bind:value={reportReason}>
              <option value="spam">spam</option>
              <option value="harassment">harassment</option>
              <option value="private-info">private information</option>
              <option value="other">other</option>
            </select></label>
            <label class="form-field"><span>context (optional)</span><textarea class="textarea" bind:value={reportDetails} rows="2" maxlength="500" placeholder="Do not include private information."></textarea></label>
            <button type="submit" class="button secondary" disabled={sending}>send report →</button>
            <button type="button" class="remove" disabled={sending} on:click={() => reportCommentId = null}>[ cancel ]</button>
          </form>
        {:else}
          <button type="button" class="remove report-trigger" disabled={sending} on:click={() => { reportCommentId = comment.id; error = ''; notice = ''; }}>[ report ]</button>
        {/if}
        {#if user && (user.role === 'admin' || (user.role !== 'banned' && user.id === comment.authorId))}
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
.report-form {max-width:34rem;margin:.6rem 0;padding:.75rem;border:1px solid var(--color-line);background:var(--color-surface);}
.report-form .button,.report-form .remove {margin-right:.6rem;}
.report-trigger {min-height:2.75rem;}
</style>
