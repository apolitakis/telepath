/**
 * A question to the private page, asked once in a visit: may the game read a picture and a model from the page's own store, which has room for
 * 1 GB, into the graphics card? Only the real page can answer. It goes to `play/store` in the page's database. Delete this file once it's known.
 */
const PICTURE = '/_blob/734167f790a181e2bbdaaa8a777f99a9', MODEL = '/_blob/933b5bf60b5faf7d5b30c7a4b6d2b55d';

const words = (e: unknown): string => (e instanceof Error ? `${e.name}: ${e.message}` : String(e)).slice(0, 300);

async function fetched(url: string): Promise<string> {
  try {
    const since = performance.now(), r = await fetch(url), bytes = (await r.arrayBuffer()).byteLength;
    return `${r.status}, ${bytes} bytes, ${Math.round(performance.now() - since)} ms`;
  } catch (e) {
    return words(e);
  }
}

/** The color that the card holds after the picture went there: 200, 40, 120 if all is well. */
async function painted(url: string): Promise<string> {
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return 'no second canvas';
    const color = new Uint8Array(4);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture, 0);
    gl.readPixels(8, 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, color);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return `${img.naturalWidth} wide, ${[...color].join(' ')}`;
  } catch (e) {
    return words(e);
  }
}

export async function probe(): Promise<{ picture: string; pictureFetched: string; modelFetched: string }> {
  return { picture: await painted(PICTURE), pictureFetched: await fetched(PICTURE), modelFetched: await fetched(MODEL) };
}
