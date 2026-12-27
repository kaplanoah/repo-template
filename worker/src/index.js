import { answerSafely } from "./answer.js";

export default {
  /**
   * @param {Request} request
   * @param {import("./env.js").Env} env
   */
  fetch: (request, env) => answerSafely(request, env),
};
