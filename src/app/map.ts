import '../ui/theme.css';
import { CityMap } from '../ui/citymap.ts';
import { h } from '../ui/dom.ts';
import { fit, ui } from '../ui/fit.ts';

/** The city's map on a page of its own. `npm run map` builds it. */
const map = new CityMap('crossing', h('div.nav', null, h('span', null, 'Drag to move, scroll to zoom')));
document.body.append(map.root);
const size = (): void => fit(1, 'keys');
addEventListener('resize', size);
size();
map.show(true);
map.look(0, 0, 0.9 * ui);
Object.assign(window, { map });
function frame(): void {
  requestAnimationFrame(frame);
  map.draw(ui);
}
frame();
