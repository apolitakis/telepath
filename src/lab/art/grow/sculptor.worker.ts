import { pack, type Wanted } from './sculptor.ts';

onmessage = ({ data }: MessageEvent<Wanted>): void => {
  const sent = pack(data);
  postMessage(sent, { transfer: [sent.index.buffer, ...Object.values(sent.attributes).map((a) => a.array.buffer)] as Transferable[] });
};
