import { registerGenerateApiTokenCommand } from "./genToken";
import { registerDeactivateApiTokenCommand } from "./deactivateToken";
import { registerReactivateApiTokenCommand } from "./reactivateToken";

export const registerCommands = () => {
  registerGenerateApiTokenCommand();
  registerDeactivateApiTokenCommand();
  registerReactivateApiTokenCommand();
};
