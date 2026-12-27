import privacy from "../../docs/privacy.md" with { type: "text" };
import security from "../../docs/security.md" with { type: "text" };
import { answerSafely } from "./answer.js";

export default {
  /**
   * @param {Request} request
   * @param {import("./env.js").Env} env
   */
  fetch: (request, env) => answerSafely(request, env, { privacy, security }),
};
