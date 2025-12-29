import { writable } from 'svelte/store';
import { browser } from '$app/environment';

interface TimerState {
  time: number;
  isRunning: boolean;
  startTime: number;
}

const getInitialState = (): TimerState => {
  if (browser) {
    const saved = localStorage.getItem('timerState');
    if (saved) {
      return JSON.parse(saved);
    }
  }
  return { time: 0, isRunning: false, startTime: 0 };
};

export const timerStore = writable<TimerState>(getInitialState());

if (browser) {
  timerStore.subscribe(state => {
    localStorage.setItem('timerState', JSON.stringify(state));
  });
}
