import "./globals";
import { startApi } from "./api";
import { registerCommands } from "./commands/index";
import { initialiseDatabase } from "./database";
import { log } from "./logger";
import { frameworkManager } from "./frameworks";
import { startPortalLoop } from "./services/portalLoop";

on("onResourceStart", async (resourceName: string) => {
  if (GetCurrentResourceName() !== resourceName) return;

  log.info("[API] Resource started");

  const dbReady = await initialiseDatabase();

  if (!dbReady) {
    log.error("[API] API startup cancelled because database is not ready.");
    return;
  }

  startApi();
  registerCommands();
  startPortalLoop();
});
