<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { supabase } from '$lib/supabase';
  import type { User } from '@supabase/supabase-js';

  export let user: User;

  let weekTime = 0;
  let monthTime = 0;
  let yearTime = 0;
  let updateInterval: number | undefined;

  onMount(async () => {
    await calculateTimeAggregates();
    
    // Update every 10 seconds while component is mounted
    updateInterval = window.setInterval(() => {
      calculateTimeAggregates();
    }, 10000);
  });

  onDestroy(() => {
    if (updateInterval) clearInterval(updateInterval);
  });

  async function calculateTimeAggregates() {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearAgo = new Date(now.getFullYear(), 0, 1);

    const today = now.toISOString().split('T')[0];

    // Get current session time from localStorage
    let currentSessionTime = 0;
    const savedState = localStorage.getItem('timerState');
    if (savedState) {
      try {
        const state = JSON.parse(savedState);
        if (state.isRunning && state.startTime) {
          const elapsedWhileClosed = Math.floor((Date.now() - state.startTime) / 1000);
          currentSessionTime = (state.time || 0) + elapsedWhileClosed;
        } else {
          currentSessionTime = state.time || 0;
        }
      } catch (e) {
        console.error('Error parsing timer state:', e);
      }
    }

    const { data: weekData } = await supabase
      .from('timer_sessions')
      .select('total_time, date')
      .eq('user_id', user.id)
      .gte('date', weekAgo.toISOString().split('T')[0]);

    if (weekData) {
      weekTime = weekData.reduce((sum, d) => {
        // If this is today's data, add current session time
        if (d.date === today) {
          return sum + (d.total_time || 0) + currentSessionTime;
        }
        return sum + (d.total_time || 0);
      }, 0);
    }

    const { data: monthData } = await supabase
      .from('timer_sessions')
      .select('total_time, date')
      .eq('user_id', user.id)
      .gte('date', monthAgo.toISOString().split('T')[0]);

    if (monthData) {
      monthTime = monthData.reduce((sum, d) => {
        if (d.date === today) {
          return sum + (d.total_time || 0) + currentSessionTime;
        }
        return sum + (d.total_time || 0);
      }, 0);
    }

    const { data: yearData } = await supabase
      .from('timer_sessions')
      .select('total_time, date')
      .eq('user_id', user.id)
      .gte('date', yearAgo.toISOString().split('T')[0]);

    if (yearData) {
      yearTime = yearData.reduce((sum, d) => {
        if (d.date === today) {
          return sum + (d.total_time || 0) + currentSessionTime;
        }
        return sum + (d.total_time || 0);
      }, 0);
    }
  }

  function formatHours(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
</script>

<div class="grid grid-cols-3 gap-4">
  <div class="bg-white rounded-lg shadow p-4 text-center border-2 border-black">
    <div class="text-2xl font-bold text-red-600 mb-2">{formatHours(weekTime)}</div>
    <div class="text-sm font-semibold">THIS WEEK</div>
    <div class="text-xs text-gray-500 mt-1">168 hours total</div>
  </div>
  <div class="bg-white rounded-lg shadow p-4 text-center border-2 border-black">
    <div class="text-2xl font-bold text-red-600 mb-2">{formatHours(monthTime)}</div>
    <div class="text-sm font-semibold">THIS MONTH</div>
  </div>
  <div class="bg-white rounded-lg shadow p-4 text-center border-2 border-black">
    <div class="text-2xl font-bold text-red-600 mb-2">{formatHours(yearTime)}</div>
    <div class="text-sm font-semibold">THIS YEAR</div>
  </div>
</div>
