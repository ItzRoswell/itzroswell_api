import { IFramework, PlayerData, InventoryItem, FrameworkType } from "./types";
import { log } from "../logger";
import { ApiError } from "../errors";

const MULTIPLE_USERS_MESSAGE = "Multiple users found with specified identifier, please try using the character id";

export class QBXFramework implements IFramework {
  type: FrameworkType = "qbx";
  isReady: boolean = false;

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    const resourceState = GetResourceState("qbx_core");

    if (resourceState === "started") {
      this.isReady = true;
      log.info("[Framework] QBX detected and ready");
    } else {
      log.warn("[Framework] QBX not detected or not started");
    }
  }

  private normalizePlayer(player: any, fallback: Partial<PlayerData> = {}): PlayerData | null {
    const data = player?.PlayerData ?? player?.playerData ?? player?.data ?? player?.Data ?? player;
    if (!data || typeof data !== "object") return null;

    const charInfo = data.charinfo ?? data.charInfo ?? {};
    const firstName = charInfo.firstname ?? charInfo.firstName ?? "";
    const lastName = charInfo.lastname ?? charInfo.lastName ?? "";
    const name = data.name ?? player?.name ?? `${firstName} ${lastName}`.trim() ?? fallback.name ?? "Unknown";
    const citizenid = data.citizenid ?? data.citizenId ?? player?.citizenid ?? player?.citizenId ?? fallback.citizenid;

    return {
      id: data.source ?? player?.PlayerId ?? player?.source ?? fallback.id ?? 0,
      name: name || "Unknown",
      citizenid,
      identifier: data.identifier ?? fallback.identifier,
      identifiers: data.identifiers ?? fallback.identifiers,
      ...data,
    };
  }

  private parseJsonField(value: any): any {
    if (typeof value !== "string") return value;

    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  private getPlayerIdentifiers(playerId: number) {
    return {
      license: GetPlayerIdentifierByType(playerId.toString(), "license"),
      license2: GetPlayerIdentifierByType(playerId.toString(), "license2"),
      discord: GetPlayerIdentifierByType(playerId.toString(), "discord"),
      steam: GetPlayerIdentifierByType(playerId.toString(), "steam"),
      fivem: GetPlayerIdentifierByType(playerId.toString(), "fivem"),
    };
  }

  private async getOfflinePlayerByAnyIdentifier(identifier: string): Promise<PlayerData | null> {
    try {
      const rows = await exports.oxmysql.query_async(
        `
          SELECT
            p.userId,
            p.citizenid,
            p.cid,
            p.license,
            p.name,
            p.money,
            p.charinfo,
            p.job,
            p.gang,
            p.position,
            p.metadata,
            UNIX_TIMESTAMP(p.last_logged_out) AS lastLoggedOutUnix,
            u.license AS userLicense,
            u.license2 AS userLicense2,
            u.discord AS userDiscord,
            u.fivem AS userFivem
          FROM players p
          LEFT JOIN users u ON u.userId = p.userId
          WHERE
            p.citizenid = ?
            OR p.license = ?
            OR u.license = ?
            OR u.license2 = ?
            OR u.discord = ?
            OR u.fivem = ?
          ORDER BY p.cid ASC
          LIMIT 2
        `,
        [identifier, identifier, identifier, identifier, identifier, identifier]
      );

      if (Array.isArray(rows) && rows.length > 1) {
        throw new ApiError(409, MULTIPLE_USERS_MESSAGE);
      }

      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row) return null;

      return this.normalizePlayer(
        {
          userId: row.userId,
          citizenid: row.citizenid,
          cid: row.cid,
          license: row.license,
          name: row.name,
          money: this.parseJsonField(row.money),
          charinfo: this.parseJsonField(row.charinfo),
          job: this.parseJsonField(row.job),
          gang: this.parseJsonField(row.gang),
          position: this.parseJsonField(row.position),
          metadata: this.parseJsonField(row.metadata),
          lastLoggedOut: row.lastLoggedOutUnix,
          identifiers: {
            license: row.userLicense,
            license2: row.userLicense2,
            discord: row.userDiscord,
            fivem: row.userFivem,
          },
        },
        { identifier }
      );
    } catch (e) {
      if (e instanceof ApiError) {
        throw e;
      }

      log.error(`[QBX] Error looking up offline player by identifier ${identifier}: ${e}`);
      return null;
    }
  }

  getPlayer(playerId: number): PlayerData | null {
    try {
      const player = exports.qbx_core.GetPlayer(playerId);
      if (!player || !player.PlayerData) return null;

      return this.normalizePlayer(player, {
        id: playerId,
        identifiers: this.getPlayerIdentifiers(playerId),
      });
    } catch (e) {
      log.error(`[QBX] Error getting player ${playerId}: ${e}`);
      return null;
    }
  }

  getAllPlayers(): PlayerData[] {
    const players: PlayerData[] = [];
    for (let i = 0; i < GetNumPlayerIndices(); i++) {
      const player = this.getPlayer(parseInt(GetPlayerFromIndex(i)));
      if (player) players.push(player);
    }
    return players;
  }

  getPlayerByName(name: string): PlayerData | null {
    for (let i = 0; i < GetNumPlayerIndices(); i++) {
      const player = this.getPlayer(parseInt(GetPlayerFromIndex(i)));
      if (player && player.name.toLowerCase() === name.toLowerCase()) {
        return player;
      }
    }
    return null;
  }

  async getPlayerByIdentifier(identifier: string): Promise<PlayerData | null> {
    const onlinePlayer = this.getAllPlayers().find((player) => (
      player.identifier === identifier
      || player.citizenid === identifier
      || player.license === identifier
      || player.identifiers?.license === identifier
      || player.identifiers?.license2 === identifier
      || player.identifiers?.discord === identifier
      || player.identifiers?.fivem === identifier
    )) || null;

    return onlinePlayer ?? await this.getOfflinePlayerByAnyIdentifier(identifier);
  }

  async getPlayerByCitizenId(citizenid: string): Promise<PlayerData | null> {
    try {
      const lookup = (exports.qbx_core as any).GetPlayerByCitizenId;
      const offlineLookup = (exports.qbx_core as any).GetOfflinePlayer;
      let player: any = null;

      log.debug(`[QBX] getPlayerByCitizenId lookup=${typeof lookup} offlineLookup=${typeof offlineLookup} citizenid=${citizenid}`);

      if (typeof lookup === "function") {
        player = lookup(citizenid);
        log.debug(`[QBX] GetPlayerByCitizenId returned ${player ? "player" : "nil"}`);
      }

      if (!player && typeof offlineLookup === "function") {
        player = await offlineLookup(citizenid);
        log.debug(`[QBX] GetOfflinePlayer returned ${player ? "player" : "nil"}`);
        log.debug(`[QBX] GetOfflinePlayer typeof=${typeof player} PlayerData=${player?.PlayerData !== undefined}`);
        if (player && typeof player === "object") {
          try {
            log.debug(`[QBX] GetOfflinePlayer keys=${Object.keys(player).join(",")}`);
            log.debug(`[QBX] GetOfflinePlayer ownNames=${Object.getOwnPropertyNames(player).join(",")}`);
            log.debug(`[QBX] GetOfflinePlayer reflectKeys=${Reflect.ownKeys(player).join(",")}`);
            log.debug(`[QBX] GetOfflinePlayer constructor=${player.constructor?.name ?? "unknown"}`);
          } catch (e) {
            log.debug(`[QBX] GetOfflinePlayer keys=unavailable ${e}`);
          }
        }
      }

      const normalizedPlayer = this.normalizePlayer(player, { citizenid });
      if (normalizedPlayer) {
        log.debug(`[QBX] normalized citizenid=${normalizedPlayer.citizenid} name=${normalizedPlayer.name}`);
        return normalizedPlayer;
      }
    } catch (e) {
      log.error(`[QBX] Error looking up player by citizenid ${citizenid}: ${e}`);
    }

    const onlineFallback = this.getAllPlayers().find((player) => player.citizenid === citizenid) || null;
    log.debug(`[QBX] online fallback ${onlineFallback ? "found" : "none"} for citizenid=${citizenid}`);
    return onlineFallback;
  }

  getInventory(playerId: number): InventoryItem[] {
    try {
      const player = exports.qbx_core.GetPlayer(playerId);
      if (!player) return [];

      return player.PlayerData.items || [];
    } catch (e) {
      log.error(`[QBX] Error getting inventory for player ${playerId}: ${e}`);
      return [];
    }
  }

  addItem(playerId: number, item: string, amount: number, metadata?: any): boolean {
    try {
      const player = exports.qbx_core.GetPlayer(playerId);
      if (!player) return false;

      return player.Functions.AddItem(item, amount, metadata);
    } catch (e) {
      log.error(`[QBX] Error adding item to player ${playerId}: ${e}`);
      return false;
    }
  }

  removeItem(playerId: number, item: string, amount: number): boolean {
    try {
      const player = exports.qbx_core.GetPlayer(playerId);
      if (!player) return false;

      return player.Functions.RemoveItem(item, amount);
    } catch (e) {
      log.error(`[QBX] Error removing item from player ${playerId}: ${e}`);
      return false;
    }
  }

  getMoney(playerId: number, type: "cash" | "bank"): number {
    try {
      const player = exports.qbx_core.GetPlayer(playerId);
      if (!player) return 0;

      return player.PlayerData.money[type] || 0;
    } catch (e) {
      log.error(`[QBX] Error getting money for player ${playerId}: ${e}`);
      return 0;
    }
  }

  setMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    try {
      const player = exports.qbx_core.GetPlayer(playerId);
      if (!player) return;

      player.Functions.SetMoney(type, amount);
    } catch (e) {
      log.error(`[QBX] Error setting money for player ${playerId}: ${e}`);
    }
  }

  addMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    try {
      const player = exports.qbx_core.GetPlayer(playerId);
      if (!player) return;

      player.Functions.AddMoney(type, amount);
    } catch (e) {
      log.error(`[QBX] Error adding money to player ${playerId}: ${e}`);
    }
  }

  removeMoney(playerId: number, type: "cash" | "bank", amount: number): boolean {
    try {
      const player = exports.qbx_core.GetPlayer(playerId);
      if (!player) return false;

      return player.Functions.RemoveMoney(type, amount);
    } catch (e) {
      log.error(`[QBX] Error removing money from player ${playerId}: ${e}`);
      return false;
    }
  }

  call(method: string, ...args: any[]): any {
    try {
      return (exports.qbx_core as any)[method](...args);
    } catch (e) {
      log.error(`[QBX] Error calling method ${method}: ${e}`);
      return null;
    }
  }
}
