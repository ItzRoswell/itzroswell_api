import { reactivateApiToken } from "../database";

export const registerReactivateApiTokenCommand = () => {
  RegisterCommand(
    "reactivateapitoken",
    async (source: number, args: string[]) => {
      if (source !== 0) {
        console.log("[API] This command can only be used from the server console.");
        return;
      }

      const tokenOrPortalUrl = args.join(" ").trim();

      if (!tokenOrPortalUrl) {
        console.log("[API] Usage: reactivateapitoken <token-or-portal-url>");
        return;
      }

      try {
        const result = await reactivateApiToken(tokenOrPortalUrl);

        if (result === "reactivated") {
          console.log("[API] API token reactivated.");
          return;
        }

        if (result === "active") {
          console.log("[API] Matching API token is already active.");
          return;
        }

        console.log("[API] No API token found for the specified token or portal URL.");
      } catch (error) {
        console.error("[API] Failed to reactivate API token.");
        console.error(error);
      }
    },
    true
  );
};
