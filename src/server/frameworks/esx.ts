import { IFramework, PlayerData, InventoryItem, FrameworkType } from "./types";
import { log } from "../logger";

export class ESXFramework implements IFramework {
  type: FrameworkType = "esx";
  isReady: boolean = false;

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    const resourceState = GetResourceState("es_extended");

    if (resourceState === "started") {
      this.isReady = true;
      log.info("[Framework] ESX detected and ready");
    } else {
      log.warn("[Framework] ESX not detected or not started");
    }
  }

  getPlayer(playerId: number): PlayerData | null {
    try {
      const player = exports.es_extended.GetPlayerFromId(playerId);
      if (!player) return null;

      return {
        id: playerId,
        name: player.getName(),
        identifier: player.getIdentifier(),
        ...player,
      };
    } catch (e) {
      log.error(`[ESX] Error getting player ${playerId}: ${e}`);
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
      const lookup = (exports.es_extended as any).GetPlayerFromIdentifier || (exports.es_extended as any).GetPlayerByIdentifier;
      if (typeof lookup === "function") {
        const player = lookup(identifier);
        if (player) {
          return {
            id: player.getSource?.() || 0,
            name: player.getName?.() || "Unknown",
            identifier,
            ...player,
          };
        }
      }
    } catch (e) {
      log.error(`[ESX] Error looking up player by identifier ${identifier}: ${e}`);
    }

    return this.getAllPlayers().find((player) => player.identifier === identifier) || null;
  }

  getPlayerByCitizenId(citizenid: string): PlayerData | null {
    try {
      const lookup = (exports.es_extended as any).GetPlayerByCitizenId;
      if (typeof lookup === "function") {
        const player = lookup(citizenid);
        if (player) {
          return {
            id: player.getSource?.() || 0,
            name: player.getName?.() || "Unknown",
            citizenid,
            ...player,
          };
        }
      }
    } catch (e) {
      log.error(`[ESX] Error looking up player by citizenid ${citizenid}: ${e}`);
    }

    return this.getAllPlayers().find((player) => player.citizenid === citizenid) || null;
  }

  getInventory(playerId: number): InventoryItem[] {
    try {
      const player = exports.es_extended.GetPlayerFromId(playerId);
      if (!player) return [];

      return player.getInventory() || [];
    } catch (e) {
      log.error(`[ESX] Error getting inventory for player ${playerId}: ${e}`);
      return [];
    }
  }

  addItem(playerId: number, item: string, amount: number, metadata?: any): boolean {
    try {
      const player = exports.es_extended.GetPlayerFromId(playerId);
      if (!player) return false;

      player.addInventoryItem(item, amount);
      return true;
    } catch (e) {
      log.error(`[ESX] Error adding item to player ${playerId}: ${e}`);
      return false;
    }
  }

  removeItem(playerId: number, item: string, amount: number): boolean {
    try {
      const player = exports.es_extended.GetPlayerFromId(playerId);
      if (!player) return false;

      player.removeInventoryItem(item, amount);
      return true;
    } catch (e) {
      log.error(`[ESX] Error removing item from player ${playerId}: ${e}`);
      return false;
    }
  }

  getMoney(playerId: number, type: "cash" | "bank"): number {
    try {
      const player = exports.es_extended.GetPlayerFromId(playerId);
      if (!player) return 0;

      if (type === "cash") {
        return player.getMoney();
      } else {
        return player.getAccount("bank").money;
      }
    } catch (e) {
      log.error(`[ESX] Error getting money for player ${playerId}: ${e}`);
      return 0;
    }
  }

  setMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    try {
      const player = exports.es_extended.GetPlayerFromId(playerId);
      if (!player) return;

      if (type === "cash") {
        player.setMoney(amount);
      } else {
        player.setAccountMoney("bank", amount);
      }
    } catch (e) {
      log.error(`[ESX] Error setting money for player ${playerId}: ${e}`);
    }
  }

  addMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    try {
      const player = exports.es_extended.GetPlayerFromId(playerId);
      if (!player) return;

      if (type === "cash") {
        player.addMoney(amount);
      } else {
        player.addAccountMoney("bank", amount);
      }
    } catch (e) {
      log.error(`[ESX] Error adding money to player ${playerId}: ${e}`);
    }
  }

  removeMoney(playerId: number, type: "cash" | "bank", amount: number): boolean {
    try {
      const player = exports.es_extended.GetPlayerFromId(playerId);
      if (!player) return false;

      if (type === "cash") {
        return player.removeMoney(amount);
      } else {
        return player.removeAccountMoney("bank", amount);
      }
    } catch (e) {
      log.error(`[ESX] Error removing money from player ${playerId}: ${e}`);
      return false;
    }
  }

  call(method: string, ...args: any[]): any {
    try {
      return (exports.es_extended as any)[method](...args);
    } catch (e) {
      log.error(`[ESX] Error calling method ${method}: ${e}`);
      return null;
    }
  }
}
