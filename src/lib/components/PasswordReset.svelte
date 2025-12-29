<script lang="ts">
  import { supabase } from '$lib/supabase';
  
  let email = '';
  let message = '';
  let loading = false;
  
  async function handleReset() {
    loading = true;
    message = '';
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    });
    
    loading = false;
    
    if (error) {
      message = error.message;
    } else {
      message = 'Check your email for the password reset link!';
      email = '';
    }
  }
</script>

<div class="max-w-md mx-auto mt-8 p-6 bg-white rounded-lg shadow">
  <h2 class="text-2xl font-bold mb-4">Reset Password</h2>
  
  <form onsubmit={(e) => { e.preventDefault(); handleReset(); }}>
    <input
      type="email"
      bind:value={email}
      placeholder="Enter your email"
      required
      class="w-full px-4 py-2 border rounded-lg mb-4"
    />
    
    <button
      type="submit"
      disabled={loading}
      class="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
    >
      {loading ? 'Sending...' : 'Send Reset Link'}
    </button>
  </form>
  
  {#if message}
    <p class="mt-4 text-sm text-center text-gray-600">{message}</p>
  {/if}
</div>
