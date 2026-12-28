import worker, { type WorkerEnv } from '../../worker/index';

export const onRequest = async (context: {
  request: Request;
  env: WorkerEnv;
  waitUntil(promise: Promise<unknown>): void;
}): Promise<Response> => {
  return worker.fetch(context.request, context.env, { waitUntil: (p) => context.waitUntil(p) });
};
