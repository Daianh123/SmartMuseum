import worker, { type WorkerEnv } from '../../worker/index';

export const onRequest = async (context: {
  request: Request;
  env: WorkerEnv;
}): Promise<Response> => {
  return worker.fetch(context.request, context.env);
};
