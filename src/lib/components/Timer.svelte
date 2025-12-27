<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { supabase } from '$lib/supabase';
  import type { User } from '@supabase/supabase-js';

  export let user: User;

  let time = 0;
  let isRunning = false;
  let interval: NodeJS.Timeout | undefined;
  let lastSave = Date.now();

  onMount(async () => {
    await loadTimerData();

    window.addEventListener('beforeunload', handleBeforeUnload);
  });

  onDestroy(() => {
    if (interval) clearInterval(interval);
    window.removeEventListener('beforeunload', handleBeforeUnload);
    if (isRunning) saveTimerData();
  });

  async function loadTimerData() {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('timer_sessions')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    if (data) {
      time = data.current_time || 0;
    }
  }

  async function saveTimerData() {
    const today = new Date().toISOString().split('T')[0];
    
    const { data: existing } = await supabase
      .from('timer_sessions')
      .select('total_time')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    const previousTotal = existing?.total_time || 0;
    const newTotal = previousTotal + time;

    await supabase
      .from('timer_sessions')
      .upsert({
        user_id: user.id,
        date: today,
        current_time: time,
        total_time: newTotal
      });
  }

  function toggleTimer() {
    if (isRunning) {
      clearInterval(interval);
      saveTimerData();
    } else {
      interval = setInterval(() => {
        time++;
        
        if (Date.now() - lastSave > 10000) {
          saveTimerData();
          lastSave = Date.now();
        }
      }, 1000);
    }
    isRunning = !isRunning;
  }

  function handleBeforeUnload() {
    if (isRunning) {
      saveTimerData();
    }
  }

  function formatTime(seconds: number): string {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
</script>

<div class="bg-white rounded-lg shadow p-8 text-center">
  <h2 class="text-sm font-bold mb-4 border-2 border-black inline-block px-4 py-1">
    24 HOURS CLOCK AND DAY
  </h2>
  <div class="text-6xl font-bold mb-6 font-mono text-blue-600">
    {formatTime(time)}
  </div>
  <button
    onclick={toggleTimer}
    class="{isRunning ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-green-500 hover:bg-green-600'} text-white px-8 py-4 rounded-lg text-xl flex items-center gap-3 mx-auto transition"
  >
    {#if isRunning}
      <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
        <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
      </svg>
      Pause
    {:else}
      <svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
        <path d="M8 5v14l11-7z"/>
      </svg>
      Start
    {/if}
  </button>
</div>
