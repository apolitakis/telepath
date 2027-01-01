/** The big screens by themselves, without the city: node tools/screen/look.ts [seconds ...]. Pictures go to out/screen. */
import { launch, serve, watchForProblems } from '../browser.ts';

const [server, browser] = await Promise.all([serve(), launch()]);
const page = await browser.newPage({ viewport: { width: 1350, height: 720 } });
const problems = watchForProblems(page);
await page.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' }));
await page.goto(`${server.url}blank.html`);
for (const seconds of process.argv.slice(2).length ? process.argv.slice(2).map(Number) : [2]) for (const film of ['FACE', 'EYE', 'SEA'].slice(0, seconds === 2 ? 3 : 1)) {
  // The page is the browser's, so the names are looked up there.
  await page.evaluate(`(async () => {
    const [THREE, boards, films] = await Promise.all([import('/node_modules/.vite/deps/three.js').catch(() => import('/node_modules/three/build/three.module.js')), import('/src/lab/art/grow/boards.ts'), import('/src/lab/art/grow/screen.ts')]);
    await boards.loadFilms();
    document.body.replaceChildren();
    const r = new THREE.WebGLRenderer({ preserveDrawingBuffer: true });
    r.setSize(1350, 720);
    r.toneMapping = THREE.NoToneMapping;
    document.body.append(r.domElement);
    const s = boards.growScreen(r, [0, 0, 0], 18, 9.6, 0, films.${film});
    await new Promise((go) => setTimeout(go, 50));
    s.update(${seconds});
    const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-9, 9, 4.8, -4.8, 0.1, 10);
    camera.position.z = 3;
    scene.add(s.object);
    r.setRenderTarget(null);
    r.render(scene, camera);
  })()`);
  await page.screenshot({ path: `out/screen/look-${film.toLowerCase()}-${seconds}.png` });
}
await browser.close();
await server.close();
for (const p of problems) console.error(p);
