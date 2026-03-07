<script lang="ts">
	import { onMount } from 'svelte';
	import { 
		IconDevices, IconShield, IconPencil, IconCheck, IconX, 
		IconCopy, IconMapPin, IconCalendar, IconTrash, IconLogout
	} from '@tabler/icons-svelte';
	import { toast } from 'svelte-sonner';
	import ConfirmationModal from '$lib/components/ConfirmationModal.svelte';

	interface UserProfile {
		id: string;
		email: string;
		name: string | null;
		avatar_url: string | null;
		banned_until: string | null;
		created_at: string | null;
	}

	interface SessionInfo {
		id: string;
		ip_address: string | null;
		user_agent: string | null;
		created_at: string | null;
		expires_at: string | null;
		is_current: boolean;
	}

	let user: UserProfile | null = $state(null);
	let sessions: SessionInfo[] = $state([]);
	let loading = $state(true);

	// Editing state
	let editingName = $state(false);
	let nameInput = $state('');
	let saving = $state(false);
	let avatarFailed = $state(false);

	let userInitials = $derived.by(() => {
		if (user?.name) {
			return user.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
		}
		if (user?.email) {
			return user.email[0].toUpperCase();
		}
		return '?';
	});

	function parseUserAgent(ua: string | null): string {
		if (!ua) return 'Unknown';
		if (ua.includes('Chrome') && !ua.includes('Edg')) return 'Chrome';
		if (ua.includes('Edg')) return 'Edge';
		if (ua.includes('Firefox')) return 'Firefox';
		if (ua.includes('Safari') && !ua.includes('Chrome')) return 'Safari';
		return 'Browser';
	}

	function parseOS(ua: string | null): string {
		if (!ua) return '';
		if (ua.includes('Mac')) return 'macOS';
		if (ua.includes('Windows')) return 'Windows';
		if (ua.includes('Linux')) return 'Linux';
		if (ua.includes('Android')) return 'Android';
		if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
		return '';
	}

	function formatDate(dateStr: string | null): string {
		if (!dateStr) return '—';
		try {
			return new Date(dateStr).toLocaleDateString('en-US', {
				year: 'numeric', month: 'short', day: 'numeric',
				hour: '2-digit', minute: '2-digit'
			});
		} catch {
			return dateStr;
		}
	}

	function formatMemberSince(dateStr: string | null): string {
		if (!dateStr) return '—';
		try {
			return new Date(dateStr).toLocaleDateString('en-US', {
				year: 'numeric', month: 'long', day: 'numeric'
			});
		} catch {
			return dateStr;
		}
	}

	function startEditingName() {
		nameInput = user?.name || '';
		editingName = true;
	}

	function cancelEditingName() {
		editingName = false;
		nameInput = '';
	}

	async function saveName() {
		if (!nameInput.trim()) {
			toast.error('Name cannot be empty');
			return;
		}
		saving = true;
		try {
			const res = await fetch('/api/auth/me', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: nameInput.trim() })
			});
			if (res.ok) {
				const updated = await res.json();
				user = updated;
				editingName = false;
				toast.success('Name updated');
			} else {
				toast.error('Failed to update name');
			}
		} catch {
			toast.error('Failed to update name');
		} finally {
			saving = false;
		}
	}

	function handleNameKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter') saveName();
		if (e.key === 'Escape') cancelEditingName();
	}

	async function copyId() {
		if (!user) return;
		await navigator.clipboard.writeText(user.id);
		toast.success('ID copied');
	}

	async function revokeSession(id: string) {
		const session = sessions.find(s => s.id === id);
		const isCurrent = session?.is_current;
		
		try {
			const res = await fetch(`/api/auth/sessions/${id}`, { method: 'DELETE' });
			if (res.ok) {
				if (isCurrent) {
					toast.success('Current session revoked, logging out...');
					window.location.href = '/login';
				} else {
					sessions = sessions.filter(s => s.id !== id);
					toast.success('Session revoked');
				}
			} else {
				toast.error('Failed to revoke session');
			}
		} catch {
			toast.error('Failed to revoke session');
		}
	}

	let showRevokeAllConfirm = $state(false);
	let showRevokeCurrentConfirm = $state(false);
	let sessionIdToRevoke = $state<string | null>(null);

	function initiateRevoke(id: string) {
		const session = sessions.find(s => s.id === id);
		if (session?.is_current) {
			showRevokeCurrentConfirm = true;
		} else {
			revokeSession(id);
		}
	}

	async function revokeAllSessions() {
		try {
			const res = await fetch('/api/auth/sessions', { method: 'DELETE' });
			if (res.ok) {
				toast.success('All sessions revoked');
				window.location.href = '/login';
			} else {
				toast.error('Failed to revoke sessions');
			}
		} catch {
			toast.error('Failed to revoke sessions');
		} finally {
			showRevokeAllConfirm = false;
		}
	}

	onMount(async () => {
		try {
			const [meRes, sessRes] = await Promise.all([
				fetch('/api/auth/me'),
				fetch('/api/auth/sessions')
			]);
			if (meRes.ok) user = await meRes.json();
			if (sessRes.ok) sessions = await sessRes.json();
		} catch (e) {
			toast.error('Failed to load profile data');
		} finally {
			loading = false;
		}
	});
</script>

<div class="max-w-2xl mx-auto w-full pt-10">
	<!-- Header -->
	<div class="mb-6">
		<h1 class="text-lg font-semibold text-foreground tracking-tight">Profile</h1>
		<p class="text-xs text-muted-foreground mt-0.5">Manage your account and sessions.</p>
	</div>

	{#if loading}
		<!-- Profile Skeleton -->
		<div class="border border-border-subtle rounded-lg overflow-hidden bg-background">
			<div class="px-5 py-5 flex items-start gap-4">
				<div class="w-14 h-14 rounded-full bg-surface/30 animate-pulse shrink-0"></div>
				<div class="flex-1 space-y-2 pt-1">
					<div class="h-4 w-1/3 bg-surface/30 rounded animate-pulse"></div>
					<div class="h-3 w-1/4 bg-surface/30 rounded animate-pulse"></div>
				</div>
			</div>
			<div class="border-t border-border-subtle px-5 py-3 space-y-2.5">
				<div class="flex justify-between items-center"><div class="h-3 w-16 bg-surface/30 rounded animate-pulse"></div><div class="h-3 w-24 bg-surface/30 rounded animate-pulse"></div></div>
				<div class="flex justify-between items-center"><div class="h-3 w-24 bg-surface/30 rounded animate-pulse"></div><div class="h-3 w-32 bg-surface/30 rounded animate-pulse"></div></div>
			</div>
		</div>

		<!-- Sessions Skeleton -->
		<div class="mt-8">
			<div class="flex items-center justify-between mb-3 border-b border-border-subtle pb-2">
				<div class="h-4 w-32 bg-surface/30 rounded animate-pulse"></div>
			</div>
			<div class="space-y-1.5">
				{#each Array(2) as _}
					<div class="border border-border-subtle rounded-lg px-4 py-3 flex items-center justify-between gap-3">
						<div class="flex items-center gap-3">
							<div class="w-7 h-7 rounded bg-surface/30 animate-pulse shrink-0"></div>
							<div class="space-y-1.5">
								<div class="h-3 w-40 bg-surface/30 rounded animate-pulse"></div>
								<div class="h-2 w-24 bg-surface/30 rounded animate-pulse"></div>
							</div>
						</div>
						<div class="h-6 w-16 bg-surface/30 rounded animate-pulse"></div>
					</div>
				{/each}
			</div>
		</div>
	{:else if user}
		<!-- Profile Card -->
		<div class="border border-border-subtle rounded-lg overflow-hidden">
			<!-- Avatar + Name row -->
			<div class="px-5 py-5 flex items-start gap-4">
				{#if user.avatar_url && !avatarFailed}
					<img
						src={user.avatar_url}
						alt=""
						class="w-14 h-14 rounded-full object-cover shrink-0"
						onerror={() => avatarFailed = true}
					/>
				{:else}
					<div class="w-14 h-14 rounded-full bg-accent/10 text-accent flex items-center justify-center text-base font-bold shrink-0">
						{userInitials}
					</div>
				{/if}

				<div class="min-w-0 flex-1 pt-0.5">
					<!-- Editable Name -->
					{#if editingName}
						<div class="flex items-center gap-2">
							<input
								type="text"
								bind:value={nameInput}
								onkeydown={handleNameKeydown}
								class="bg-muted/40 border border-border-subtle rounded px-2 py-1 text-sm text-foreground outline-none focus:border-accent w-full max-w-[220px]"
								disabled={saving}
							/>
							<button
								onclick={saveName}
								disabled={saving}
								class="p-1 rounded text-accent hover:bg-accent/10 transition-colors cursor-pointer disabled:opacity-40"
								title="Save"
							>
								<IconCheck size={15} />
							</button>
							<button
								onclick={cancelEditingName}
								class="p-1 rounded text-muted-foreground hover:bg-muted/50 transition-colors cursor-pointer"
								title="Cancel"
							>
								<IconX size={15} />
							</button>
						</div>
					{:else}
						<div class="flex items-center gap-2 group">
							<h2 class="text-sm font-semibold text-foreground truncate">{user.name || 'No name set'}</h2>
							<button
								onclick={startEditingName}
								class="p-0.5 rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground transition-opacity cursor-pointer"
								title="Edit name"
							>
								<IconPencil size={13} />
							</button>
						</div>
					{/if}
					<p class="text-xs text-muted-foreground mt-0.5">{user.email}</p>
				</div>
			</div>

			<!-- Details -->
			<div class="border-t border-border-subtle px-5 py-3 space-y-2.5">
				<div class="flex items-center justify-between">
					<span class="text-[11px] text-muted-foreground uppercase tracking-wider">User ID</span>
					<div class="flex items-center gap-1.5">
						<span class="text-[11px] text-muted-foreground font-mono">{user.id.slice(0, 8)}…{user.id.slice(-4)}</span>
						<button onclick={copyId} class="p-0.5 rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer" title="Copy full ID">
							<IconCopy size={12} />
						</button>
					</div>
				</div>
				<div class="flex items-center justify-between">
					<span class="text-[11px] text-muted-foreground uppercase tracking-wider">Member since</span>
					<span class="text-[11px] text-muted-foreground">{formatMemberSince(user.created_at)}</span>
				</div>
				{#if user.banned_until}
					<div class="flex items-center justify-between">
						<span class="text-[11px] text-muted-foreground uppercase tracking-wider">Status</span>
						<span class="text-[11px] text-red-400 flex items-center gap-1">
							<IconShield size={11} />
							Restricted until {formatDate(user.banned_until)}
						</span>
					</div>
				{/if}
			</div>
		</div>

		<!-- Active Sessions -->
		<div class="mt-8">
			<div class="flex items-center justify-between mb-3 border-b border-border-subtle pb-2">
				<div class="flex items-center gap-2">
					<h2 class="text-[13px] font-semibold text-foreground">Active Sessions</h2>
					<span class="text-[10px] bg-muted/50 text-muted-foreground px-1.5 py-0.5 rounded font-medium">{sessions.length}</span>
				</div>
				{#if sessions.length > 1}
					<button
						onclick={() => showRevokeAllConfirm = true}
						class="text-[11px] font-medium text-red-500 hover:text-red-600 transition-colors cursor-pointer"
					>
						Revoke all sessions
					</button>
				{/if}
			</div>

			{#if sessions.length === 0}
				<div class="border border-border-subtle rounded-lg px-5 py-8 text-center">
					<IconDevices size={20} class="text-muted-foreground mx-auto mb-1.5 opacity-40" />
					<p class="text-xs text-muted-foreground">No active sessions.</p>
				</div>
			{:else}
				<div class="space-y-1.5">
					{#each sessions as session, i}
						<div class="border border-border-subtle rounded-lg px-4 py-3 flex items-center justify-between gap-3">
							<div class="flex items-center gap-3 min-w-0">
								<div class="w-7 h-7 rounded bg-muted/50 flex items-center justify-center shrink-0">
									<IconDevices size={14} class="text-muted-foreground" />
								</div>
								<div class="min-w-0">
									<p class="text-[12px] font-medium text-foreground leading-tight">
										{parseUserAgent(session.user_agent)}{#if parseOS(session.user_agent)} · {parseOS(session.user_agent)}{/if}
										{#if session.is_current}<span class="text-[10px] text-accent ml-1.5">current</span>{/if}
									</p>
									<div class="flex items-center gap-2.5 mt-0.5 text-[11px] text-muted-foreground">
										{#if session.ip_address}
											<span class="flex items-center gap-0.5">
												<IconMapPin size={10} />
												{session.ip_address}
											</span>
										{/if}
										{#if session.created_at}
											<span class="flex items-center gap-0.5">
												<IconCalendar size={10} />
												{formatDate(session.created_at)}
											</span>
										{/if}
									</div>
								</div>
							</div>
							<button
								onclick={() => initiateRevoke(session.id)}
								class="text-[11px] font-medium text-muted-foreground hover:text-red-500 transition-colors px-2 py-1 rounded hover:bg-red-500/10 cursor-pointer"
							>
								Revoke
							</button>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>

<!-- Revoke All Confirmation -->
<ConfirmationModal
  bind:show={showRevokeAllConfirm}
  title="Revoke all sessions?"
  message="This will sign you out of all devices immediately, including your current session."
  confirmText="Revoke All"
  confirmIcon={IconTrash}
  cancelIcon={IconX}
  onConfirm={revokeAllSessions}
  critical={true}
/>

<!-- Revoke Current Session Confirmation -->
<ConfirmationModal
  bind:show={showRevokeCurrentConfirm}
  title="Revoke current session?"
  message="You'll be signed out of this device and redirected to the login page."
  confirmText="Revoke & Logout"
  confirmIcon={IconLogout}
  cancelIcon={IconX}
  onConfirm={() => {
    const current = sessions.find(s => s.is_current);
    if (current) revokeSession(current.id);
  }}
  critical={true}
/>

<style>
</style>
