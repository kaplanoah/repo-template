import { answerRequest } from "./answer.js";

export default {
  /** @param {Request} request */
  fetch: (request) => answerRequest(request),
};
