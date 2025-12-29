<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { supabase } from '$lib/supabase';
  import type { User } from '@supabase/supabase-js';
  import type { Task } from '$lib/types';

  export let user: User;

  let imperativeTasks: Task[] = [
    { id: '1', user_id: user.id, text: 'Kneel down and pray', completed: false, type: 'imperative' },
    { id: '2', user_id: user.id, text: 'Meditate for 30 minutes', completed: false, type: 'imperative' },
    { id: '3', user_id: user.id, text: 'Maintaining Mistakes book', completed: false, type: 'imperative' },
    { id: '4', user_id: user.id, text: 'Reviewing', completed: false, type: 'imperative' }
  ];

  let mandatoryTasks: Task[] = [];
  let newTask = '';
  let checkInterval: number | undefined;

  onMount(async () => {
    await loadTasks();
    await checkAndResetTasks();
    
    // Check every minute for day change
    checkInterval = window.setInterval(() => {
      checkAndResetTasks();
    }, 60000);
  });

  onDestroy(() => {
    if (checkInterval) clearInterval(checkInterval);
  });

  async function checkAndResetTasks() {
    const today = new Date().toISOString().split('T')[0];
    
    // Check imperative tasks in localStorage
    const lastResetImperative = localStorage.getItem('lastResetImperative');
    if (lastResetImperative !== today) {
      // Reset imperative tasks
      imperativeTasks = imperativeTasks.map(t => ({ ...t, completed: false }));
      localStorage.setItem('lastResetImperative', today);
    } else {
      // Load saved state
      const savedImperative = localStorage.getItem('imperativeTasks');
      if (savedImperative) {
        try {
          imperativeTasks = JSON.parse(savedImperative);
        } catch (e) {
          console.error('Error parsing imperative tasks:', e);
        }
      }
    }

    // Check mandatory tasks in database
    const { data: resetData } = await supabase
      .from('tasks')
      .select('last_reset')
      .eq('user_id', user.id)
      .eq('type', 'mandatory')
      .limit(1)
      .single();

    const lastResetMandatory = resetData?.last_reset?.split('T')[0];
    
    if (lastResetMandatory !== today) {
      // Reset all mandatory tasks
      await supabase
        .from('tasks')
        .update({ 
          completed: false,
          last_reset: new Date().toISOString()
        })
        .eq('user_id', user.id)
        .eq('type', 'mandatory');
      
      await loadTasks();
    }
  }

  async function loadTasks() {
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .eq('type', 'mandatory')
      .order('created_at');

    if (data) {
      mandatoryTasks = data;
    }
  }

  async function toggleTask(task: Task) {
    if (task.type === 'imperative') {
      imperativeTasks = imperativeTasks.map(t =>
        t.id === task.id ? { ...t, completed: !t.completed } : t
      );
      // Save to localStorage
      localStorage.setItem('imperativeTasks', JSON.stringify(imperativeTasks));
    } else {
      mandatoryTasks = mandatoryTasks.map(t =>
        t.id === task.id ? { ...t, completed: !t.completed } : t
      );

      await supabase
        .from('tasks')
        .update({ completed: !task.completed })
        .eq('id', task.id);
    }
  }

  async function addTask() {
    if (!newTask.trim()) return;

    const { data } = await supabase
      .from('tasks')
      .insert({
        user_id: user.id,
        text: newTask,
        type: 'mandatory',
        completed: false,
        last_reset: new Date().toISOString()
      })
      .select()
      .single();

    if (data) {
      mandatoryTasks = [...mandatoryTasks, data];
      newTask = '';
    }
  }

  async function deleteTask(taskId: string) {
    await supabase
      .from('tasks')
      .delete()
      .eq('id', taskId);

    mandatoryTasks = mandatoryTasks.filter(t => t.id !== taskId);
  }
</script>

<!-- Imperative Work -->
<div class="bg-white rounded-lg shadow p-4">
  <h2 class="font-bold text-lg mb-4 text-red-600 border-b-2 border-red-600 pb-2">
    IMPERATIVE WORK
  </h2>
  <div class="space-y-3">
    {#each imperativeTasks as task, idx}
      <div class="flex items-start gap-2">
        <input
          type="checkbox"
          checked={task.completed}
          onchange={() => toggleTask(task)}
          class="mt-1 w-5 h-5 cursor-pointer"
        />
        <label class="flex-1 text-sm">
          {idx + 1}. {task.text}
        </label>
      </div>
    {/each}
  </div>
</div>

<!-- Mandatory Work -->
<div class="bg-white rounded-lg shadow p-4">
  <h2 class="font-bold text-lg mb-4 text-red-600 border-b-2 border-red-600 pb-2">
    ABSOLUTELY MANDATORY WORK
  </h2>
  <div class="space-y-3 mb-4">
    {#each mandatoryTasks as task}
      <div class="flex items-start gap-2">
        <input
          type="checkbox"
          checked={task.completed}
          onchange={() => toggleTask(task)}
          class="mt-1 w-5 h-5 cursor-pointer"
        />
        <label class="flex-1 text-sm">{task.text}</label>
        <button
          onclick={() => deleteTask(task.id)}
          class="text-red-500 hover:text-red-700 text-xs"
        >
          ✕
        </button>
      </div>
    {/each}
  </div>
  <div class="flex gap-2">
    <input
      type="text"
      bind:value={newTask}
      onkeypress={(e) => e.key === 'Enter' && addTask()}
      placeholder="Add new task..."
      class="flex-1 px-3 py-2 border rounded text-sm"
    />
    <button
      onclick={addTask}
      class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
    >
      +
    </button>
  </div>
</div>
