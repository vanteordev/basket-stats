/**
 * Vídeo enlazado y sincronizado (v2, funcionalidad 15; PROYECTO.md §6). Lógica pura →
 * __tests__/video-test.ts.
 *
 * Cada jugada guarda la hora real del móvil (wall_time). El usuario sincroniza UN punto
 * (p. ej. el salto inicial): offset = segundo del vídeo − hora real de esa jugada. Con eso,
 * cualquier jugada se encuentra en el vídeo: segundo = hora real + offset.
 */

export type VideoSource =
  | { kind: 'youtube'; id: string }
  | { kind: 'drive'; id: string }
  | { kind: 'file'; uri: string }
  | { kind: 'url'; uri: string };

/** Reconoce un enlace de YouTube, Google Drive, un archivo del móvil o un vídeo directo */
export function parseVideoUrl(raw: string | null | undefined): VideoSource | null {
  const url = (raw ?? '').trim();
  if (!url) return null;
  if (url.startsWith('file://') || url.startsWith('content://') || url.startsWith('ph://')) return { kind: 'file', uri: url };

  const yt =
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|live\/|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(url);
  if (yt) return { kind: 'youtube', id: yt[1] };

  const drive = /drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([A-Za-z0-9_-]{10,})/.exec(url);
  if (drive) return { kind: 'drive', id: drive[1] };

  if (/^https?:\/\/\S+\.(mp4|mov|m4v|webm)(\?\S*)?$/i.test(url)) return { kind: 'url', uri: url };
  return null;
}

/** Offset (ms) a partir del segundo del vídeo en que ocurre la jugada de referencia */
export function computeOffset(videoSeconds: number, refWallIso: string): number {
  return Math.round(videoSeconds * 1000 - new Date(refWallIso).getTime());
}

/**
 * Segundo del vídeo donde ver una jugada. `leadIn` = segundos antes para ver cómo se llega a ella.
 * Nunca negativo.
 */
export function videoSecondsFor(eventWallIso: string, offsetMs: number, leadIn = 4): number {
  const s = (new Date(eventWallIso).getTime() + offsetMs) / 1000 - leadIn;
  return Math.max(0, Math.round(s * 10) / 10);
}

/** "1:02:05" / "12:07" */
export function formatVideoTime(seconds: number): string {
  const t = Math.max(0, Math.floor(seconds));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}

/** Página HTML con el reproductor de YouTube controlable desde la app (seekTo + aviso del tiempo) */
export function youtubePlayerHtml(videoId: string): string {
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;padding:0;background:#000;height:100%;overflow:hidden}#player{position:absolute;inset:0}</style></head>
<body><div id="player"></div>
<script src="https://www.youtube.com/iframe_api"></script>
<script>
  var player;
  function post(m){ if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  function onYouTubeIframeAPIReady(){
    player = new YT.Player('player', { width:'100%', height:'100%', videoId:${JSON.stringify(videoId)},
      playerVars:{ playsinline:1, rel:0, modestbranding:1 },
      events:{ onReady:function(){ post({type:'ready'}); }, onError:function(e){ post({type:'error', code:e.data}); } } });
  }
  window.seekTo = function(s){ if (player && player.seekTo){ player.seekTo(s, true); player.playVideo(); } };
  setInterval(function(){ if (player && player.getCurrentTime) post({type:'time', t: player.getCurrentTime()}); }, 500);
</script></body></html>`;
}

/** Enlace de vista previa de Drive (se puede ver, pero no saltar a un segundo desde la app) */
export const drivePreviewUrl = (id: string) => `https://drive.google.com/file/d/${id}/preview`;
