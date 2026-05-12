import { randomBytes } from "crypto";
import { deactivateAllApiTokens } from "../database";

export const registerGenerateApiTokenCommand = () => {
  RegisterCommand(
    "generateapitoken",
    async (source: number) => {
      if (source !== 0) {
        console.log("[API] This command can only be used from the server console.");
        return;
      }

      const token = randomBytes(32).toString("hex");

      try {
        await deactivateAllApiTokens();

        await exports.oxmysql.insert_async(
          "INSERT INTO `itzroswell_apiTokens` (`ApiToken`, `Active`) VALUES (?, ?)",
          [token, true]
        );

        console.log("====================================");
        console.log("[API] Generated API token:");
        console.log(token);
        console.log("[API] Existing active tokens were deactivated.");
        console.log("[API] New token saved to database as active.");
        console.log("====================================");
      } catch (error) {
        console.error("[API] Failed to save generated API token to database.");
        console.error(error);
      }
    },
    true
  );
};
