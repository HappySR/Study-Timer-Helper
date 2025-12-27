<script lang="ts">
  import { onMount } from 'svelte';
  import { supabase } from '$lib/supabase';
  import type { User } from '@supabase/supabase-js';

  export let user: User | null = null;

  let quote = '';

  onMount(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('quotes')
      .select('text')
      .eq('user_id', user.id)
      .single();

    if (data) {
      quote = data.text;
    }
  });

  async function saveQuote() {
    if (!user) return;
    await supabase
      .from('quotes')
      .upsert({
        user_id: user.id,
        text: quote
      });
  }
</script>

<div class="bg-white rounded-lg shadow p-6 border-2 border-black">
  <h2 class="text-lg font-bold mb-4 text-center">FOR TITLES</h2>
  <textarea
    bind:value={quote}
    on:blur={saveQuote}
    placeholder="Write your motivational quotes here..."
    class="w-full px-4 py-3 border rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    rows="4"
  ></textarea>
</div>
