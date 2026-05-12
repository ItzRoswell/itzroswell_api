import { getActiveRegisteredPortalTokens, RegisteredPortalToken } from "../database";
import { log } from "../logger";

const PORTAL_LOOP_INTERVAL = 20_000;

let portalLoopStarted = false;
let portalLoopRunning = false;

const processPortalToken = async (portalToken: RegisteredPortalToken) => {
  log.debug(`[PortalLoop] Processing registered portal token ID ${portalToken.id} for ${portalToken.portalUrl}`);
};

const runPortalLoop = async () => {
  if (portalLoopRunning) {
    log.warn("[PortalLoop] Previous run still active, skipping this interval.");
    return;
  }

  portalLoopRunning = true;

  try {
    const portalTokens = await getActiveRegisteredPortalTokens();

    for (const portalToken of portalTokens) {
      await processPortalToken(portalToken);
    }
  } catch (error) {
    log.error(`[PortalLoop] Failed to process registered portal tokens: ${error}`);
  } finally {
    portalLoopRunning = false;
  }
};

export const startPortalLoop = () => {
  if (portalLoopStarted) {
    return;
  }

  portalLoopStarted = true;
  log.info(`[PortalLoop] Started. Checking registered portal tokens every ${PORTAL_LOOP_INTERVAL / 1000} seconds.`);

  setInterval(() => {
    void runPortalLoop();
  }, PORTAL_LOOP_INTERVAL);

  void runPortalLoop();
};
