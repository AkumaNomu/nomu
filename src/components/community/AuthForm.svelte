<script lang="ts">
  import { onMount } from 'svelte';
  export let mode: 'login' | 'register' = 'login';
  let username = '';
  let password = '';
  let user: { id:string; username:string } | null = null;
  let configured = true;
  let registrationEnabled = false;
  let busy = false;
  let status = '';
  let error = '';
  function safeReturn() {
    if (typeof window === 'undefined') return '/';
    const candidate = new URLSearchParams(window.location.search).get('return') ?? '/';
    return candidate.startsWith('/') && !candidate.startsWith('//') && !candidate.includes('\\') ? candidate : '/';
  }
  onMount(async () => {
    try {
      const response = await fetch('/api/auth/me');
      const data = await response.json() as { configured:boolean; registrationEnabled?:boolean; user:typeof user };
      configured = data.configured; registrationEnabled = data.registrationEnabled === true; user = data.user;
    } catch { configured = false; registrationEnabled = false; }
  });
  async function submit(event: SubmitEvent) {
    busy = true; error = ''; status = '';
    try {
      const form = event.currentTarget as HTMLFormElement;
      const token = form.querySelector<HTMLInputElement>('[name="cf-turnstile-response"]')?.value ?? '';
      const response = await fetch(`/api/auth/${mode}`, {
        method:'POST', headers: {'content-type':'application/json'}, credentials:'same-origin',
        body:JSON.stringify({username,password,turnstileToken:token})
      });
      const data = await response.json() as { error?:string; ok?:boolean; username?:string; message?:string };
      if (!response.ok) throw new Error(data.error ?? 'Unable to continue.');
      if (data.message) { status = data.message; return; }
      window.location.assign(safeReturn());
    } catch (e) { error = (e as Error).message; }
    finally { busy = false; }
  }
  async function logout() {
    busy = true;
    try { await fetch('/api/auth/logout', { method:'POST' }); window.location.reload(); }
    finally { busy = false; }
  }
</script>
{#if mode === 'register' && (!configured || !registrationEnabled)}
  <p class="status">Account registration is currently unavailable.</p>
{:else if !configured}
  <p class="status">Account service is temporarily unavailable.</p>
{:else if user}
  <div class="tool-frame"><div class="tool-frame-heading">[ session active ]</div><div class="tool-frame-content">
    <p>signed in as <strong>@{user.username}</strong></p><button class="button secondary" disabled={busy} on:click={logout}>log out →</button>
  </div></div>
{:else}
  <div class="tool-frame"><div class="tool-frame-heading">[ {mode === 'register' ? 'register a handle' : 'sign in'} / username + password ]</div><div class="tool-frame-content">
    <form on:submit|preventDefault={submit}>
      <label class="form-field" for="account-username"><span>username (3–24 characters)</span><input id="account-username" class="input" required type="text" autocomplete="username" spellcheck="false" pattern="[a-zA-Z0-9_-]{3,24}" bind:value={username} /></label>
      <label class="form-field" for="account-password"><span>password {mode === 'register' ? '(12+ characters)' : ''}</span><input id="account-password" class="input" required type="password" minlength={mode === 'register' ? 12 : undefined} maxlength="128" autocomplete={mode === 'register' ? 'new-password' : 'current-password'} bind:value={password} /></label>
      <slot />
      <button type="submit" disabled={busy || !configured} class="button">{busy ? 'working…' : mode === 'register' ? 'create account →' : 'log in →'}</button>
    </form>
    {#if error}<p class="status error" role="alert">{error}</p>{/if}
    {#if status}<p class="status success" role="status">{status}</p>{/if}
    {#if mode === 'login'}<p class="mono"><a href={`/account/register/?return=${encodeURIComponent(safeReturn())}`}>new here? create an account</a></p>
    {:else}<p class="mono"><a href={`/account/?return=${encodeURIComponent(safeReturn())}`}>already registered? log in</a></p><p class="entry-meta">No email is collected. Password reset by email is unavailable; keep your password in a password manager.</p>{/if}
  </div></div>
{/if}
