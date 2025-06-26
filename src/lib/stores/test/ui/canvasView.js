import { writable } from "svelte/store";

//export const canvasView = writable({ zoom: 100, x: 0, y: 0 });
export const canvasView = writable({
  x: 0,
  y: 0,
  zoom: 1
});
