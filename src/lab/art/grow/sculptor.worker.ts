import { pack } from './sculptor.ts';
import type { ShapeName } from './shapes.ts';

onmessage = ({ data }: MessageEvent<ShapeName>): void => {
  const sent = pack(data);
  postMessage(sent, { transfer: [sent.index.buffer, ...Object.values(sent.attributes).map((a) => a.array.buffer)] as Transferable[] });
};
