import { createServices } from "./lib/services";
export { createServices };
export { InputProblem } from "../core";
let instance: ReturnType<typeof createServices> | undefined;
export function getServices() {
  return (instance ??= createServices());
}
export { checkEmail } from "./lib/validation";
