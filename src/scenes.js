// Scene themes use pre-drawn pictures (public/scenes). The drawings they were made from are in
// scripts/scene-art.js. Pictures are far lighter for a phone to paint than big live SVGs.
export const SCENE_KINDS = [
  'soccer', 'starwars', 'fortnite', 'roblox', 'minecraft', 'rookie',
  'christmas', 'confetti', 'watercolor', 'sketchbook',
];
const KNOWN = new Set(SCENE_KINDS);

/** CSS `background-image` value for a scene, laid out for portrait or landscape. */
export function sceneUrl(kind, portrait) {
  if (!KNOWN.has(kind)) return 'none';
  return `url("/scenes/${kind}-${portrait ? 'p' : 'l'}.webp")`;
}
