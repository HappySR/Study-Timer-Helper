<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { supabase } from '$lib/supabase';
  import type { User } from '@supabase/supabase-js';
  import Timer from '$lib/components/Timer.svelte';
  import TodoList from '$lib/components/TodoList.svelte';
  import Statistics from '$lib/components/Statistics.svelte';
  import QuoteSection from '$lib/components/QuoteSection.svelte';
  import TimeStats from '$lib/components/TimeStats.svelte';

  let user: User | null = null;
  let loading = true;
  let currentView: 'timer' | 'stats' = 'timer';
  
  // Auth states
  let authMode: 'signin' | 'signup' = 'signin';
  let email = '';
  let password = '';
  let confirmPassword = '';
  let authError = '';
  let authLoading = false;

  onMount(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    user = session?.user ?? null;
    loading = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      user = session?.user ?? null;
    });

    onDestroy(() => subscription.unsubscribe());
  });

  async function handleSignIn() {
    authError = '';
    authLoading = true;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    authLoading = false;

    if (error) {
      authError = error.message;
    } else {
      user = data.user;
      email = '';
      password = '';
    }
  }

  async function handleSignUp() {
    authError = '';

    if (password !== confirmPassword) {
      authError = 'Passwords do not match';
      return;
    }

    if (password.length < 6) {
      authError = 'Password must be at least 6 characters';
      return;
    }

    authLoading = true;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin
      }
    });

    authLoading = false;

    if (error) {
      authError = error.message;
    } else {
      authError = '';
      alert('Account created! Please check your email to verify your account.');
      authMode = 'signin';
      email = '';
      password = '';
      confirmPassword = '';
    }
  }

  async function handleSubmit() {
    if (authMode === 'signin') {
      await handleSignIn();
    } else {
      await handleSignUp();
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    user = null;
  }

  function switchAuthMode() {
    authMode = authMode === 'signin' ? 'signup' : 'signin';
    authError = '';
    password = '';
    confirmPassword = '';
  }
</script>

<svelte:head>
  <title>Study Timer Helper</title>
</svelte:head>

{#if loading}
  <div class="flex items-center justify-center min-h-screen bg-gray-50">
    <div class="text-xl">Loading...</div>
  </div>
{:else if !user}
  <div class="flex items-center justify-center min-h-screen bg-linear-to-br from-blue-50 to-indigo-100">
    <div class="bg-white p-8 rounded-lg shadow-xl max-w-md w-full">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-gray-800 mb-2">Study Timer Helper</h1>
        <p class="text-gray-600">Track your study sessions and boost productivity</p>
      </div>

      <div class="mb-6">
        <div class="flex rounded-lg bg-gray-100 p-1">
          <button
            onclick={() => switchAuthMode()}
            class="flex-1 py-2 rounded-md transition {authMode === 'signin' ? 'bg-white shadow text-blue-600 font-semibold' : 'text-gray-600'}"
          >
            Sign In
          </button>
          <button
            onclick={() => switchAuthMode()}
            class="flex-1 py-2 rounded-md transition {authMode === 'signup' ? 'bg-white shadow text-blue-600 font-semibold' : 'text-gray-600'}"
          >
            Sign Up
          </button>
        </div>
      </div>

      <form onsubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        <div class="space-y-4">
          <div>
            <label for="email" class="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              bind:value={email}
              required
              placeholder="your@email.com"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label for="password" class="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              bind:value={password}
              required
              placeholder="••••••••"
              class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {#if authMode === 'signup'}
            <div>
              <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                bind:value={confirmPassword}
                required
                placeholder="••••••••"
                class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          {/if}

          {#if authError}
            <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {authError}
            </div>
          {/if}

          <button
            type="submit"
            disabled={authLoading}
            class="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {#if authLoading}
              <span class="flex items-center justify-center gap-2">
                <svg class="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </span>
            {:else}
              {authMode === 'signin' ? 'Sign In' : 'Create Account'}
            {/if}
          </button>
        </div>
      </form>

      <div class="mt-6 text-center text-sm text-gray-600">
        {#if authMode === 'signin'}
          <p>
            Don't have an account?
            <button onclick={switchAuthMode} class="text-blue-600 hover:underline font-semibold">
              Sign up
            </button>
          </p>
        {:else}
          <p>
            Already have an account?
            <button onclick={switchAuthMode} class="text-blue-600 hover:underline font-semibold">
              Sign in
            </button>
          </p>
        {/if}
      </div>

      <!-- <div class="mt-8 text-xs text-gray-500 bg-gray-50 p-4 rounded-lg">
        <p class="font-semibold mb-2">📋 Setup Instructions:</p>
        <ol class="list-decimal list-inside space-y-1">
          <li>Create a Supabase project</li>
          <li>Enable Email authentication in Supabase</li>
          <li>Add credentials to .env file</li>
          <li>Create required database tables</li>
        </ol>
      </div> -->
    </div>
  </div>
{:else}
  <div class="min-h-screen bg-gray-50">
    <!-- Header -->
    <div class="bg-white shadow-sm border-b">
      <div class="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <h1 class="text-2xl font-bold text-gray-800">Study Timer Helper</h1>
        <div class="flex gap-4 items-center">
          <button
            onclick={() => currentView = 'timer'}
            class="px-4 py-2 rounded-lg {currentView === 'timer' ? 'bg-blue-500 text-white' : 'bg-gray-200'}"
          >
            Timer
          </button>
          <button
            onclick={() => currentView = 'stats'}
            class="px-4 py-2 rounded-lg flex items-center gap-2 {currentView === 'stats' ? 'bg-blue-500 text-white' : 'bg-gray-200'}"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/>
            </svg>
            Statistics
          </button>
          <div class="flex items-center gap-3 border-l pl-4">
            <span class="text-sm text-gray-600">{user.email}</span>
            <button
              onclick={signOut}
              class="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center gap-2"
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
              </svg>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>

    {#if currentView === 'timer'}
      <div class="max-w-7xl mx-auto p-6">
        <div class="grid grid-cols-12 gap-6">
          <!-- Left Column -->
          <div class="col-span-3 space-y-6">
            <TodoList {user} />
          </div>

          <!-- Center Column -->
          <div class="col-span-6 space-y-6">
            <Timer {user} />
            <TimeStats {user} />
            <QuoteSection {user} />
          </div>

          <!-- Right Column -->
          <div class="col-span-3">
            <div class="bg-white rounded-lg shadow p-4">
              <div class="border-2 border-black px-4 py-2 mb-4 text-center">
                <h2 class="font-bold">DATE / MONTH / YEAR</h2>
                <div class="text-sm mt-2">
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </div>
              </div>
              <div class="mt-4 text-sm text-gray-600 space-y-2">
                <p><strong>User:</strong> {user.email}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    {:else}
      <Statistics {user} />
    {/if}
  </div>
{/if}

<style>
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  .animate-spin {
    animation: spin 1s linear infinite;
  }
</style>
