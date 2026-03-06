<script lang="ts">
    import { onMount } from 'svelte';
    import { goto } from '$app/navigation';
    import { IconEye, IconEyeOff } from '@tabler/icons-svelte';
    import favicon from '$lib/assets/favicon.svg';
    import { toast } from 'svelte-sonner';

    onMount(async () => {
        try {
            const res = await fetch('/api/auth/me');
            if (res.ok) {
                goto('/d/dashboard');
            }
        } catch (e) {
            // Not authenticated, stay on login page
        }
    });

    let email = $state('');
    let password = $state('');
    let showPassword = $state(false);
    let isSubmitting = $state(false);

    let emailError = $state('');
    let passwordError = $state('');

    function validateEmail(email: string) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    async function handleLogin(e: Event) {
        e.preventDefault();
        emailError = '';
        passwordError = '';

        let isValid = true;

        if (!email) {
            emailError = 'Email address is required';
            isValid = false;
        } else if (!validateEmail(email)) {
            emailError = 'Please enter a valid email address';
            isValid = false;
        }

        if (!password) {
            passwordError = 'Password is required';
            isValid = false;
        }

        if (isValid) {
            isSubmitting = true;
            try {
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });
                if (res.ok) {
                    window.location.href = '/d/dashboard';
                } else {
                    const data = await res.json();
                    toast.error(data.detail || 'Login failed');
                }
            } catch (err) {
                toast.error('Network error. Please try again.');
            } finally {
                isSubmitting = false;
            }
        }
    }
</script>

<div class="login-wrapper">
    <!-- Logo -->
    <a href="/" class="logo-link">
        <img src={favicon} alt="Logo" class="logo" />
    </a>

    <!-- Card -->
    <div class="login-card">
        <h1 class="login-title">Login</h1>
        <p class="login-subtitle">
            Don't have an account?
            <a href="/signup" class="link-accent">Sign up</a>
        </p>

        <!-- Google OAuth -->
        <button class="google-btn" type="button" onclick={() => window.location.href = `/api/auth/google?next_url=${encodeURIComponent(window.location.origin + '/d/dashboard')}`}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" class="google-icon">
                <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"/>
                <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"/>
                <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"/>
                <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"/>
            </svg>
            LOGIN WITH GOOGLE
        </button>

        <!-- Divider -->
        <div class="divider"></div>

        <!-- Form -->
        <form onsubmit={handleLogin} novalidate>
            <!-- Email -->
            <div class="field-group">
                <label for="email" class="field-label">
                    Email <span class="required">*</span>
                </label>
                <input
                    type="email"
                    id="email"
                    bind:value={email}
                    class="field-input {emailError ? 'field-input--error' : ''}"
                    placeholder="you@example.com"
                    autocomplete="email"
                />
                {#if emailError}
                    <p class="field-error">{emailError}</p>
                {/if}
            </div>

            <!-- Password -->
            <div class="field-group">
                <div class="field-label-row">
                    <label for="password" class="field-label">
                        Password <span class="required">*</span>
                    </label>
                    <a href="/forgot-password" class="forgot-link">Forgot password?</a>
                </div>
                <div class="password-wrapper">
                    <input
                        type={showPassword ? "text" : "password"}
                        id="password"
                        bind:value={password}
                        class="field-input {passwordError ? 'field-input--error' : ''}"
                        placeholder="••••••••"
                        autocomplete="current-password"
                    />
                    <button
                        type="button"
                        class="toggle-password"
                        onclick={() => showPassword = !showPassword}
                        aria-label="Toggle password visibility"
                    >
                        {#if showPassword}
                            <IconEyeOff size={16} stroke={2} />
                        {:else}
                            <IconEye size={16} stroke={2} />
                        {/if}
                    </button>
                </div>
                {#if passwordError}
                    <p class="field-error">{passwordError}</p>
                {/if}
            </div>

            <!-- Submit -->
            <button
                type="submit"
                disabled={isSubmitting}
                class="submit-btn"
            >
                {#if isSubmitting}
                    <svg class="spinner" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle class="spinner-track" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                        <path class="spinner-fill" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    LOGGING IN...
                {:else}
                    LOGIN
                {/if}
            </button>
        </form>
    </div>

    <!-- Footer -->
    <div class="mt-8 text-center text-[11px] text-muted-foreground">
        By signing in, you agree to ZeroSend
        <a href="#" class="underline hover:text-foreground ml-1">Terms of Service</a> and 
        <a href="#" class="underline hover:text-foreground ml-1">Privacy Policy</a>.
    </div>
</div>

<style>
    /* ── Layout ── */
    .login-wrapper {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 100dvh;
        padding: 2rem 1rem;
        background: var(--theme-bg-primary);
    }

    /* ── Logo ── */
    .logo-link {
        display: inline-flex;
        margin-bottom: 1.75rem;
        outline: none;
    }
    .logo-link:hover .logo {
        transform: scale(1.06);
    }
    .logo {
        height: 2.5rem;
        width: auto;
        transition: transform 0.2s ease;
    }

    /* ── Card ── */
    .login-card {
        width: 100%;
        max-width: 400px;
        background: var(--theme-bg-secondary);
        border: 1px solid var(--theme-border-subtle);
        border-radius: 0.5rem;
        padding: 1.75rem 1.75rem 1.5rem;
    }

    /* ── Header ── */
    .login-title {
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--theme-fg-primary);
        margin: 0 0 0.25rem;
        letter-spacing: -0.01em;
    }
    .login-subtitle {
        font-size: 0.8rem;
        color: var(--theme-fg-secondary);
        margin: 0 0 1.25rem;
    }
    .link-accent {
        color: var(--theme-fg-primary);
        text-decoration: underline;
        text-underline-offset: 2px;
        font-weight: 500;
        transition: color 0.15s;
    }
    .link-accent:hover {
        color: var(--theme-accent-primary);
    }

    /* ── Google Button ── */
    .google-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        width: 100%;
        height: 2.5rem;
        background: var(--theme-bg-primary);
        border: 1px solid var(--theme-border-subtle);
        border-radius: 0.375rem;
        color: var(--theme-fg-primary);
        font-size: 0.75rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        cursor: pointer;
        transition: background 0.15s, border-color 0.15s;
    }
    .google-btn:hover {
        background: var(--theme-bg-hover);
        border-color: var(--theme-border-default);
    }
    .google-icon {
        width: 1rem;
        height: 1rem;
        flex-shrink: 0;
    }

    /* ── Divider ── */
    .divider {
        height: 1px;
        background: var(--theme-border-subtle);
        margin: 1.25rem 0;
    }

    /* ── Form Fields ── */
    .field-group {
        margin-bottom: 0.875rem;
    }
    .field-label {
        display: block;
        font-size: 0.8rem;
        font-weight: 600;
        color: var(--theme-fg-primary);
        margin-bottom: 0.375rem;
    }
    .required {
        color: #f43f5e;
    }
    .field-label-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
    }
    .forgot-link {
        font-size: 0.7rem;
        color: var(--theme-fg-tertiary);
        text-decoration: none;
        transition: color 0.15s;
    }
    .forgot-link:hover {
        color: var(--theme-fg-primary);
        text-decoration: underline;
        text-underline-offset: 2px;
    }

    .field-input {
        display: block;
        width: 100%;
        height: 2.25rem;
        padding: 0 0.75rem;
        background: var(--theme-bg-tertiary);
        border: 1px solid var(--theme-border-subtle);
        border-radius: 0.375rem;
        color: var(--theme-fg-primary);
        font-size: 0.8rem;
        font-family: inherit;
        outline: none;
        transition: border-color 0.15s, box-shadow 0.15s;
    }
    .field-input::placeholder {
        color: var(--theme-fg-tertiary);
        opacity: 0.6;
    }
    .field-input:hover {
        border-color: var(--theme-border-default);
    }
    .field-input:focus {
        border-color: var(--theme-border-focus);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--theme-border-focus) 20%, transparent);
    }
    .field-input--error {
        border-color: #f43f5e;
    }
    .field-input--error:focus {
        border-color: #f43f5e;
        box-shadow: 0 0 0 2px rgba(244, 63, 94, 0.15);
    }
    .field-error {
        margin: 0.25rem 0 0;
        font-size: 0.7rem;
        color: #f43f5e;
        font-weight: 500;
    }

    /* ── Password toggle ── */
    .password-wrapper {
        position: relative;
    }
    .password-wrapper .field-input {
        padding-right: 2.5rem;
    }
    .toggle-password {
        position: absolute;
        right: 0;
        top: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 2.5rem;
        height: 2.25rem;
        background: none;
        border: none;
        color: var(--theme-fg-tertiary);
        cursor: pointer;
        transition: color 0.15s;
    }
    .toggle-password:hover {
        color: var(--theme-fg-primary);
    }

    /* ── Submit Button ── */
    .submit-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        width: 100%;
        height: 2.5rem;
        margin-top: 1rem;
        background: var(--theme-fg-primary);
        color: var(--theme-bg-primary);
        border: none;
        border-radius: 0.375rem;
        font-size: 0.8rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        font-family: inherit;
        cursor: pointer;
        transition: opacity 0.15s, transform 0.1s;
    }
    .submit-btn:hover:not(:disabled) {
        opacity: 0.9;
    }
    .submit-btn:active:not(:disabled) {
        transform: scale(0.98);
    }
    .submit-btn:disabled {
        opacity: 0.65;
        cursor: not-allowed;
    }

    /* ── Spinner ── */
    .spinner {
        width: 1rem;
        height: 1rem;
        animation: spin 0.7s linear infinite;
    }
    .spinner-track {
        opacity: 0.25;
    }
    .spinner-fill {
        opacity: 0.8;
    }
    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }

    /* ── Footer ── */
    .login-footer {
        margin-top: 1.5rem;
        font-size: 0.7rem;
        color: var(--theme-fg-tertiary);
        text-align: center;
    }
    .footer-link {
        color: var(--theme-fg-primary);
        text-decoration: underline;
        text-underline-offset: 2px;
        font-weight: 500;
        transition: color 0.15s;
    }
    .footer-link:hover {
        color: var(--theme-accent-primary);
    }
</style>
