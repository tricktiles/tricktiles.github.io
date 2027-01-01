// What people can pick for their secret. The server uses these too. Only add to them: somebody's secret is kept by its words.
const list = o => Object.assign(Object.create(null), o);
export const COLORS = list({ red: '#e8323c', orange: '#ff8a3c', yellow: '#ffd93b', green: '#35b45a', teal: '#1f9e8f', blue: '#3a6be0', purple: '#9b62f2', pink: '#ff8fd0', brown: '#8a5a34', gray: '#8d93a8', black: '#17131f', white: '#ffffff' });
export const ANIMALS = list({ fox: '🦊', bear: '🐻', panda: '🐼', frog: '🐸', octopus: '🐙', owl: '🦉', turtle: '🐢', unicorn: '🦄', bee: '🐝', penguin: '🐧', lion: '🦁', dolphin: '🐬' });
