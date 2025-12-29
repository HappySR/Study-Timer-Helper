<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { supabase } from '$lib/supabase';
  import type { User } from '@supabase/supabase-js';

  export let user: User;

  let time = 0;
  let isRunning = false;
  let interval: number | undefined;
  let lastSave = Date.now();
  let sessionStartTime = 0;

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
    
    // Check localStorage FIRST for any saved state
    const savedState = localStorage.getItem('timerState');
    let localTime = 0;
    let shouldAutoStart = false;
    
    if (savedState) {
      try {
        const state = JSON.parse(savedState);
        if (state.isRunning && state.startTime) {
          // Timer was running - calculate elapsed time
          const elapsedWhileClosed = Math.floor((Date.now() - state.startTime) / 1000);
          localTime = (state.time || 0) + elapsedWhileClosed;
          shouldAutoStart = true;
        } else {
          // Timer was paused - use the saved time directly
          localTime = state.time || 0;
        }
      } catch (e) {
        console.error('Error parsing timer state:', e);
      }
    }
    
    // Load from Supabase
    const { data } = await supabase
      .from('timer_sessions')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    // Use the greater value between localStorage and database
    if (data && data.current_time > localTime) {
      time = data.current_time;
    } else {
      time = localTime;
    }

    // Auto-start if it was running
    if (shouldAutoStart) {
      startTimer();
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

    await supabase
      .from('timer_sessions')
      .upsert({
        user_id: user.id,
        date: today,
        current_time: time,
        total_time: previousTotal + time
      });

    // Save to localStorage
    localStorage.setItem('timerState', JSON.stringify({
      time,
      isRunning,
      startTime: isRunning ? sessionStartTime : 0
    }));
  }

  function startTimer() {
    sessionStartTime = Date.now();
    isRunning = true;
    
    interval = window.setInterval(() => {
      time++;
      
      if (Date.now() - lastSave > 10000) {
        saveTimerData();
        lastSave = Date.now();
      }
    }, 1000);

    // Save state immediately
    localStorage.setItem('timerState', JSON.stringify({
      time,
      isRunning: true,
      startTime: sessionStartTime
    }));
  }

  function stopTimer() {
    if (interval) clearInterval(interval);
    isRunning = false;
    saveTimerData();
    
    localStorage.setItem('timerState', JSON.stringify({
      time,
      isRunning: false,
      startTime: 0
    }));
  }

  function toggleTimer() {
    if (isRunning) {
      stopTimer();
    } else {
      startTimer();
    }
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
    on:click={toggleTimer}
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
