import { log } from "./logger";
import { frameworkManager } from "./frameworks";
import { isValidApiToken, savePortalUrlForToken } from "./database";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { IFramework } from "./frameworks/types";
import { ApiError } from "./errors";

const PORT = GetConvarInt("api_port", GetConvarInt("net_port", 30120) + 1);

const app = express();

const parseEndpoint = (endpoint: string) => {
  const match = endpoint.match(/^([^:]+):(\d+)$/);

  if (!match) {
    return {
      ip: endpoint,
      port: GetConvarInt("net_port", 30120),
    };
  }

  return {
    ip: match[1],
    port: parseInt(match[2], 10),
  };
};

const getServerInfo = (requestHost: string) => {
  const tcpEndpoint = GetConvar("endpoint_add_tcp", `0.0.0.0:${GetConvarInt("net_port", 30120)}`);
  const endpoint = parseEndpoint(tcpEndpoint);
  const listingIpOverride = GetConvar("sv_listingIpOverride", "");
  const serverIp = listingIpOverride || (endpoint.ip === "0.0.0.0" ? requestHost : endpoint.ip);
  const gameName = GetConvar("gamename", "gta5");
  const serverType = gameName === "rdr3" ? "RedM" : "FiveM";

  return {
    name: GetConvar("sv_hostname", "FiveM Server"),
    projectName: GetConvar("sv_projectName", ""),
    projectDescription: GetConvar("sv_projectDesc", ""),
    ip: serverIp,
    port: endpoint.port,
    apiPort: PORT,
    maxPlayers: GetConvarInt("sv_maxclients", 48),
    type: serverType,
    framework: frameworkManager.getDetectedFramework(),
  };
};

const getPortalUrlFromRequest = (req: express.Request): string | null => {
  const headerPortalUrl = req.header("X-ItzRoswell-PortalURL");
  const bodyPortalUrl = typeof req.body?.portal_url === "string" ? req.body.portal_url : null;
  const queryPortalUrl = typeof req.query.portal_url === "string" ? req.query.portal_url : null;

  return headerPortalUrl ?? bodyPortalUrl ?? queryPortalUrl ?? null;
};

const registerPortal = async (req: express.Request, res: express.Response) => {
  const portalUrl = getPortalUrlFromRequest(req);

  if (!portalUrl) {
    return res.status(400).json({ error: "portal_url is required" });
  }

  try {
    new URL(portalUrl);
  } catch {
    return res.status(400).json({ error: "portal_url must be a valid URL" });
  }

  const token = req.header("X-ItzRoswell-Token");

  if (!token) {
    return res.status(401).json({ error: "Missing API token" });
  }

  const saved = await savePortalUrlForToken(token, portalUrl);

  if (!saved) {
    return res.status(401).json({ error: "Invalid or inactive API token" });
  }

  res.json(getServerInfo(req.hostname));
};

app.use(helmet());
app.use(cors());
app.use(express.json());

const authenticateApiToken = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const token = req.header("X-ItzRoswell-Token");

  if (!token) {
    return res.status(401).json({ error: "Missing API token" });
  }

  const valid = await isValidApiToken(token);

  if (!valid) {
    return res.status(401).json({ error: "Invalid or inactive API token" });
  }

  next();
};

app.use(authenticateApiToken);

export const startApi = () => {
  const getFramework = (): IFramework => frameworkManager.getFramework();

  const findPlayer = async (searchValue: string | undefined, explicitCitizenId?: string | undefined) => {
    const framework = getFramework();
    const identifier = searchValue;
    const citizenid = explicitCitizenId ?? searchValue;

    log.debug(`[API] player search identifier=${identifier ?? "<none>"} citizenid=${citizenid ?? "<none>"} framework=${framework.type} ready=${framework.isReady}`);

    if (!identifier && !citizenid) {
      return null;
    }

    let player = null;

    if (identifier && framework.getPlayerByIdentifier) {
      player = await framework.getPlayerByIdentifier(identifier);
    }

    if (!player && citizenid && framework.getPlayerByCitizenId) {
      player = await framework.getPlayerByCitizenId(citizenid);
    }

    if (!player) {
      player = framework
        .getAllPlayers()
        .find((p) => p.identifier === identifier || p.citizenid === citizenid || p.license === identifier) || null;
      log.debug(`[API] allPlayers fallback ${player ? "found" : "none"} for search=${searchValue ?? explicitCitizenId}`);
    }

    return player;
  };

  app.get("/", (_, res) => {
    const framework = getFramework();
    res.json({
      ok: true,
      message: "FiveM API online",
      framework: frameworkManager.getDetectedFramework(),
      frameworkReady: framework.isReady,
    });
  });

  app.get("/register", registerPortal);
  app.post("/register", registerPortal);

  app.get("/players", (_, res) => {
    const framework = getFramework();
    const players = framework.getAllPlayers();

    res.json({
      count: players.length,
      players,
    });
  });

  app.get("/players/search", async (req, res) => {
    const identifier = req.query.identifier as string | undefined;
    const citizenid = req.query.citizenid as string | undefined;

    if (!identifier && !citizenid) {
      return res.status(400).json({
        error: "Query parameter identifier or citizenid is required, or use /players/search/:identifier",
      });
    }

    let player = null;

    try {
      player = await findPlayer(identifier, citizenid);
    } catch (error) {
      if (error instanceof ApiError) {
        return res.status(error.statusCode).json({ error: error.message });
      }

      throw error;
    }

    if (!player) {
      log.warn(`[API] /players/search not found identifier=${identifier ?? "<none>"} citizenid=${citizenid ?? "<none>"}`);
      return res.status(404).json({ error: "Player not found" });
    }

    res.json(player);
  });

  app.get("/players/search/:identifier", async (req, res) => {
    const identifier = decodeURIComponent(req.params.identifier);
    let player = null;

    try {
      player = await findPlayer(identifier);
    } catch (error) {
      if (error instanceof ApiError) {
        return res.status(error.statusCode).json({ error: error.message });
      }

      throw error;
    }

    if (!player) {
      log.warn(`[API] /players/search/:identifier not found identifier=${identifier}`);
      return res.status(404).json({ error: "Player not found" });
    }

    res.json(player);
  });

  app.get("/players/:id", (req, res) => {
    const framework = getFramework();
    const playerId = parseInt(req.params.id);
    const player = framework.getPlayer(playerId);

    if (!player) {
      return res.status(404).json({ error: "Player not found" });
    }

    res.json(player);
  });

  app.get("/inventory/:playerId", (req, res) => {
    const framework = getFramework();
    const playerId = parseInt(req.params.playerId);
    const inventory = framework.getInventory(playerId);

    if (inventory.length === 0 && !framework.getPlayer(playerId)) {
      return res.status(404).json({ error: "Player not found" });
    }

    res.json({
      playerId,
      items: inventory,
    });
  });

  app.listen(PORT, () => {
    log.info(`[API] Listening on :${PORT}`);
    log.info(`[API] Using framework: ${frameworkManager.getDetectedFramework()}`);
  });
};
