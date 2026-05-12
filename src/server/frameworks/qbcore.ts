import { IFramework, PlayerData, InventoryItem, FrameworkType } from "./types";
import { log } from "../logger";

export class QBCoreFramework implements IFramework {
  type: FrameworkType = "qbcore";
  isReady: boolean = false;

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    const resourceState = GetResourceState("qb-core");

    if (resourceState === "started") {
      this.isReady = true;
      log.info("[Framework] QBCore detected and ready");
    } else {
      log.warn("[Framework] QBCore not detected or not started");
    }
  }

  getPlayer(playerId: number): PlayerData | null {
    try {
      const player = exports["qb-core"].GetPlayer(playerId);
      if (!player || !player.PlayerData) return null;

      return {
        id: playerId,
        name: player.PlayerData.charInfo?.firstname + " " + player.PlayerData.charInfo?.lastname,
        citizenid: player.PlayerData.citizenId,
        ...player.PlayerData,
      };
    } catch (e) {
      log.error(`[QBCore] Error getting player ${playerId}: ${e}`);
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

  getPlayerByIdentifier(identifier: string): PlayerData | null {
    try {
      const lookup = (exports["qb-core"] as any).GetPlayerByIdentifier;
      if (typeof lookup === "function") {
        const player = lookup(identifier);
        if (player && player.PlayerData) {
          return {
            id: player.PlayerId || 0,
            name: player.PlayerData.charInfo?.firstname + " " + player.PlayerData.charInfo?.lastname,
            citizenid: player.PlayerData.citizenId,
            identifier,
            ...player.PlayerData,
          };
        }
      }
    } catch (e) {
      log.error(`[QBCore] Error looking up player by identifier ${identifier}: ${e}`);
    }

    return this.getAllPlayers().find((player) => player.identifier === identifier) || null;
  }

  getPlayerByCitizenId(citizenid: string): PlayerData | null {
    try {
      const lookup = (exports["qb-core"] as any).GetPlayerByCitizenId;
      if (typeof lookup === "function") {
        const player = lookup(citizenid);
        if (player && player.PlayerData) {
          return {
            id: player.PlayerId || 0,
            name: player.PlayerData.charInfo?.firstname + " " + player.PlayerData.charInfo?.lastname,
            citizenid,
            ...player.PlayerData,
          };
        }
      }
    } catch (e) {
      log.error(`[QBCore] Error looking up player by citizenid ${citizenid}: ${e}`);
    }

    return this.getAllPlayers().find((player) => player.citizenid === citizenid) || null;
  }

  getInventory(playerId: number): InventoryItem[] {
    try {
      const player = exports["qb-core"].GetPlayer(playerId);
      if (!player) return [];

      return player.PlayerData.items || [];
    } catch (e) {
      log.error(`[QBCore] Error getting inventory for player ${playerId}: ${e}`);
      return [];
    }
  }

  addItem(playerId: number, item: string, amount: number, metadata?: any): boolean {
    try {
      const player = exports["qb-core"].GetPlayer(playerId);
      if (!player) return false;

      return player.Functions.AddItem(item, amount, metadata);
    } catch (e) {
      log.error(`[QBCore] Error adding item to player ${playerId}: ${e}`);
      return false;
    }
  }

  removeItem(playerId: number, item: string, amount: number): boolean {
    try {
      const player = exports["qb-core"].GetPlayer(playerId);
      if (!player) return false;

      return player.Functions.RemoveItem(item, amount);
    } catch (e) {
      log.error(`[QBCore] Error removing item from player ${playerId}: ${e}`);
      return false;
    }
  }

  getMoney(playerId: number, type: "cash" | "bank"): number {
    try {
      const player = exports["qb-core"].GetPlayer(playerId);
      if (!player) return 0;

      return player.PlayerData.money[type] || 0;
    } catch (e) {
      log.error(`[QBCore] Error getting money for player ${playerId}: ${e}`);
      return 0;
    }
  }

  setMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    try {
      const player = exports["qb-core"].GetPlayer(playerId);
      if (!player) return;

      player.Functions.SetMoney(type, amount);
    } catch (e) {
      log.error(`[QBCore] Error setting money for player ${playerId}: ${e}`);
    }
  }

  addMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    try {
      const player = exports["qb-core"].GetPlayer(playerId);
      if (!player) return;

      player.Functions.AddMoney(type, amount);
    } catch (e) {
      log.error(`[QBCore] Error adding money to player ${playerId}: ${e}`);
    }
  }

  removeMoney(playerId: number, type: "cash" | "bank", amount: number): boolean {
    try {
      const player = exports["qb-core"].GetPlayer(playerId);
      if (!player) return false;

      return player.Functions.RemoveMoney(type, amount);
    } catch (e) {
      log.error(`[QBCore] Error removing money from player ${playerId}: ${e}`);
      return false;
    }
  }

  call(method: string, ...args: any[]): any {
    try {
      return (exports["qb-core"] as any)[method](...args);
    } catch (e) {
      log.error(`[QBCore] Error calling method ${method}: ${e}`);
      return null;
    }
  }
}
