import { deactivateApiToken } from "../database";

export const registerDeactivateApiTokenCommand = () => {
  RegisterCommand(
    "deactivateapitoken",
    async (source: number, args: string[]) => {
      if (source !== 0) {
        console.log("[API] This command can only be used from the server console.");
        return;
      }

      const tokenOrPortalUrl = args.join(" ").trim();

      if (!tokenOrPortalUrl) {
        console.log("[API] Usage: deactivateapitoken <token-or-portal-url>");
        return;
      }

      try {
        const result = await deactivateApiToken(tokenOrPortalUrl);

        if (result === "deactivated") {
          console.log("[API] API token deactivated.");
          return;
        }

        if (result === "inactive") {
          console.log("[API] Matching API token is already inactive.");
          return;
        }

        console.log("[API] No API token found for the specified token or portal URL.");
      } catch (error) {
        console.error("[API] Failed to deactivate API token.");
        console.error(error);
      }
    },
    true
  );
};
