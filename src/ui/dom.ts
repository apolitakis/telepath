type Child = Node | string | null | undefined | false;

/** Makes an element. `h('p.small', { title: 'x' }, 'text')`. */
export function h(tag: string, props?: Record<string, unknown> | null, ...children: Child[]): HTMLElement {
  const [name, ...classes] = tag.split('.');
  const e = document.createElement(name || 'div');
  if (classes.length) e.className = classes.join(' ');
  for (const [key, value] of Object.entries(props ?? {})) {
    if (key.startsWith('on')) e.addEventListener(key.slice(2), value as EventListener);
    else if (key in e) Object.assign(e, { [key]: value });
    else e.setAttribute(key, String(value));
  }
  e.append(...children.filter((c): c is Node | string => c !== null && c !== undefined && c !== false));
  return e;
}
