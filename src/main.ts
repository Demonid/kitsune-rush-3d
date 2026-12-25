import './style.css';
import { GameEngine } from './game/GameEngine';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const uiRoot = document.getElementById('ui-root') as HTMLElement | null;

if (!canvas || !uiRoot) {
  throw new Error('No se encontraron los elementos #game-canvas o #ui-root en index.html');
}

const engine = new GameEngine(canvas, uiRoot);

window.addEventListener('beforeunload', () => {
  engine.dispose();
});
