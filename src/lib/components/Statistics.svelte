<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { supabase } from '$lib/supabase';
  import type { User } from '@supabase/supabase-js';
  import type { StatsData } from '$lib/types';

  export let user: User;

  let weeklyStats: StatsData[] = [];
  let monthlyStats: StatsData[] = [];
  let weekTime = 0;
  let monthTime = 0;
  let yearTime = 0;
  let updateInterval: number | undefined;

  onMount(async () => {
    await loadStats();
    
    // Update every 10 seconds
    updateInterval = window.setInterval(() => {
      loadStats();
    }, 10000);
  });

  onDestroy(() => {
    if (updateInterval) clearInterval(updateInterval);
  });

  function getCurrentSessionTime(): number {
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
    return currentSessionTime;
  }

  async function loadStats() {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const currentSessionTime = getCurrentSessionTime();
    
    // Weekly stats
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const { data } = await supabase
      .from('timer_sessions')
      .select('date, total_time')
      .eq('user_id', user.id)
      .gte('date', weekAgo.toISOString().split('T')[0])
      .order('date');

    if (data) {
      weeklyStats = data.map(d => {
        const dateStr = d.date;
        const timeToUse = dateStr === today 
          ? (d.total_time || 0) + currentSessionTime 
          : (d.total_time || 0);
        
        return {
          date: new Date(d.date).toLocaleDateString('en-US', { weekday: 'short' }),
          hours: parseFloat((timeToUse / 3600).toFixed(2))
        };
      });

      weekTime = data.reduce((sum, d) => {
        if (d.date === today) {
          return sum + (d.total_time || 0) + currentSessionTime;
        }
        return sum + (d.total_time || 0);
      }, 0);
    }

    // Monthly stats
    const monthAgo = new Date(now.getFullYear(), now.getMonth(), 1);
    const { data: monthData } = await supabase
      .from('timer_sessions')
      .select('date, total_time')
      .eq('user_id', user.id)
      .gte('date', monthAgo.toISOString().split('T')[0])
      .order('date');

    if (monthData) {
      monthlyStats = monthData.map(d => {
        const dateStr = d.date;
        const timeToUse = dateStr === today 
          ? (d.total_time || 0) + currentSessionTime 
          : (d.total_time || 0);
        
        return {
          date: new Date(d.date).getDate().toString(),
          hours: parseFloat((timeToUse / 3600).toFixed(2))
        };
      });

      monthTime = monthData.reduce((sum, d) => {
        if (d.date === today) {
          return sum + (d.total_time || 0) + currentSessionTime;
        }
        return sum + (d.total_time || 0);
      }, 0);
    }

    // Yearly stats
    const yearAgo = new Date(now.getFullYear(), 0, 1);
    const { data: yearData } = await supabase
      .from('timer_sessions')
      .select('date, total_time')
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

<div class="max-w-7xl mx-auto p-6">
  <div class="space-y-8">
    <!-- Weekly Bar Chart -->
    <div class="bg-white rounded-lg shadow p-6">
      <h2 class="text-2xl font-bold mb-6">Weekly Study Hours</h2>
      <div class="h-80">
        <svg class="w-full h-full" viewBox="0 0 600 300">
          <g transform="translate(50, 20)">
            <!-- Y-axis -->
            <line x1="0" y1="0" x2="0" y2="240" stroke="#e5e7eb" stroke-width="2"/>
            <!-- X-axis -->
            <line x1="0" y1="240" x2="500" y2="240" stroke="#e5e7eb" stroke-width="2"/>
            
            <!-- Y-axis labels -->
            {#each [0, 2, 4, 6, 8, 10] as label}
              {@const y = 240 - (label / 10) * 200}
              <line x1="-5" y1={y} x2="0" y2={y} stroke="#9ca3af" stroke-width="1"/>
              <text x="-10" y={y + 5} text-anchor="end" class="text-xs fill-gray-600">{label}h</text>
            {/each}
            
            {#each weeklyStats as stat, i}
              {@const x = (i * 500) / Math.max(weeklyStats.length, 1) + 40}
              {@const height = Math.max((stat.hours / 10) * 200, 2)}
              {@const y = 240 - height}
              
              <rect
                x={x}
                y={y}
                width="40"
                height={height}
                fill="#3b82f6"
                rx="2"
              />
              <text x={x + 20} y="260" text-anchor="middle" class="text-xs fill-gray-700">{stat.date}</text>
              <text x={x + 20} y={y - 5} text-anchor="middle" class="text-xs fill-gray-900 font-semibold">{stat.hours}h</text>
            {/each}
          </g>
        </svg>
      </div>
    </div>

    <!-- Monthly Line Chart -->
    <div class="bg-white rounded-lg shadow p-6">
      <h2 class="text-2xl font-bold mb-6">Monthly Study Trend</h2>
      <div class="h-80">
        <svg class="w-full h-full" viewBox="0 0 600 300">
          <g transform="translate(50, 20)">
            <!-- Y-axis -->
            <line x1="0" y1="0" x2="0" y2="240" stroke="#e5e7eb" stroke-width="2"/>
            <!-- X-axis -->
            <line x1="0" y1="240" x2="500" y2="240" stroke="#e5e7eb" stroke-width="2"/>
            
            <!-- Y-axis labels -->
            {#each [0, 2, 4, 6, 8, 10] as label}
              {@const y = 240 - (label / 10) * 200}
              <line x1="-5" y1={y} x2="0" y2={y} stroke="#9ca3af" stroke-width="1"/>
              <text x="-10" y={y + 5} text-anchor="end" class="text-xs fill-gray-600">{label}h</text>
            {/each}
            
            {#if monthlyStats.length > 1}
              <!-- Line path -->
              <polyline
                points={monthlyStats.map((stat, i) => {
                  const x = (i * 500) / (monthlyStats.length - 1);
                  const y = 240 - (stat.hours / 10) * 200;
                  return `${x},${y}`;
                }).join(' ')}
                fill="none"
                stroke="#8b5cf6"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              
              <!-- Data points -->
              {#each monthlyStats as stat, i}
                {@const x = (i * 500) / (monthlyStats.length - 1)}
                {@const y = 240 - (stat.hours / 10) * 200}
                
                <circle cx={x} cy={y} r="5" fill="#8b5cf6" stroke="white" stroke-width="2"/>
                
                {#if i % 3 === 0}
                  <text x={x} y="260" text-anchor="middle" class="text-xs fill-gray-700">{stat.date}</text>
                  <text x={x} y={y - 10} text-anchor="middle" class="text-xs fill-gray-900 font-semibold">{stat.hours}h</text>
                {/if}
              {/each}
            {:else if monthlyStats.length === 1}
              {@const x = 250}
              {@const y = 240 - (monthlyStats[0].hours / 10) * 200}
              <circle cx={x} cy={y} r="5" fill="#8b5cf6" stroke="white" stroke-width="2"/>
              <text x={x} y="260" text-anchor="middle" class="text-xs fill-gray-700">{monthlyStats[0].date}</text>
              <text x={x} y={y - 10} text-anchor="middle" class="text-xs fill-gray-900 font-semibold">{monthlyStats[0].hours}h</text>
            {/if}
          </g>
        </svg>
      </div>
    </div>

    <!-- Summary Cards -->
    <div class="grid grid-cols-3 gap-6">
      <div class="bg-linear-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-lg font-semibold">This Week</h3>
          <svg class="w-8 h-8 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
          </svg>
        </div>
        <p class="text-4xl font-bold mb-2">{formatHours(weekTime)}</p>
        <p class="text-sm opacity-90">Keep up the great work!</p>
        <div class="mt-4 h-2 bg-white/30 rounded-full overflow-hidden">
          <div 
            class="h-full bg-white rounded-full transition-all duration-500"
            style="width: {Math.min((weekTime / (168 * 3600)) * 100, 100)}%"
          ></div>
        </div>
      </div>

      <div class="bg-linear-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-lg font-semibold">This Month</h3>
          <svg class="w-8 h-8 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
          </svg>
        </div>
        <p class="text-4xl font-bold mb-2">{formatHours(monthTime)}</p>
        <p class="text-sm opacity-90">Building consistency</p>
        <div class="mt-4 h-2 bg-white/30 rounded-full overflow-hidden">
          <div 
            class="h-full bg-white rounded-full transition-all duration-500"
            style="width: {Math.min((monthTime / (720 * 3600)) * 100, 100)}%"
          ></div>
        </div>
      </div>

      <div class="bg-linear-to-br from-indigo-500 to-indigo-600 rounded-lg shadow-lg p-6 text-white">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-lg font-semibold">This Year</h3>
          <svg class="w-8 h-8 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/>
          </svg>
        </div>
        <p class="text-4xl font-bold mb-2">{formatHours(yearTime)}</p>
        <p class="text-sm opacity-90">Amazing progress!</p>
        <div class="mt-4 h-2 bg-white/30 rounded-full overflow-hidden">
          <div 
            class="h-full bg-white rounded-full transition-all duration-500"
            style="width: {Math.min((yearTime / (8760 * 3600)) * 100, 100)}%"
          ></div>
        </div>
      </div>
    </div>

    <!-- Additional Stats -->
    <div class="bg-white rounded-lg shadow p-6">
      <h2 class="text-2xl font-bold mb-6">Study Insights</h2>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="text-center p-4 bg-gray-50 rounded-lg">
          <div class="text-3xl font-bold text-blue-600 mb-1">
            {weekTime > 0 ? Math.round(weekTime / 7 / 3600 * 10) / 10 : 0}h
          </div>
          <div class="text-sm text-gray-600">Daily Average</div>
        </div>
        <div class="text-center p-4 bg-gray-50 rounded-lg">
          <div class="text-3xl font-bold text-purple-600 mb-1">
            {monthlyStats.length > 0 ? Math.max(...monthlyStats.map(s => s.hours)) : 0}h
          </div>
          <div class="text-sm text-gray-600">Best Day</div>
        </div>
        <div class="text-center p-4 bg-gray-50 rounded-lg">
          <div class="text-3xl font-bold text-green-600 mb-1">
            {monthlyStats.filter(s => s.hours > 0).length}
          </div>
          <div class="text-sm text-gray-600">Active Days</div>
        </div>
        <div class="text-center p-4 bg-gray-50 rounded-lg">
          <div class="text-3xl font-bold text-orange-600 mb-1">
            {monthlyStats.filter(s => s.hours > 0).length > 0 
              ? Math.round(monthTime / monthlyStats.filter(s => s.hours > 0).length / 3600 * 10) / 10 
              : 0}h
          </div>
          <div class="text-sm text-gray-600">Avg per Active Day</div>
        </div>
      </div>
    </div>
  </div>
</div>
