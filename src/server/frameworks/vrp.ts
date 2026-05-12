import { IFramework, PlayerData, InventoryItem, FrameworkType } from "./types";
import { log } from "../logger";

export class VRPFramework implements IFramework {
  type: FrameworkType = "vrp";
  isReady: boolean = false;

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    const resourceState = GetResourceState("vRP");

    if (resourceState === "started") {
      this.isReady = true;
      log.info("[Framework] vRP detected and ready");
    } else {
      log.warn("[Framework] vRP not detected or not started");
    }
  }

  getPlayer(playerId: number): PlayerData | null {
    try {
      const user_id = exports.vRP.getUserId(playerId);
      if (!user_id) return null;

      const name = exports.vRP.getUserFullName(user_id);

      return {
        id: playerId,
        name: name || "Unknown",
        user_id: user_id,
      };
    } catch (e) {
      log.error(`[vRP] Error getting player ${playerId}: ${e}`);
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
      const lookup = (exports.vRP as any).getUserByIdentifier;
      if (typeof lookup === "function") {
        const user_id = lookup(identifier);
        if (user_id) {
          const name = exports.vRP.getUserFullName(user_id);
          return {
            id: 0,
            name: name || "Unknown",
            identifier,
            user_id,
          };
        }
      }
    } catch (e) {
      log.error(`[vRP] Error looking up player by identifier ${identifier}: ${e}`);
    }

    return this.getAllPlayers().find((player) => player.identifier === identifier) || null;
  }

  getPlayerByCitizenId(citizenid: string): PlayerData | null {
    log.warn(`[vRP] Citizen ID lookup is not supported by default`);
    return this.getAllPlayers().find((player) => player.citizenid === citizenid) || null;
  }

  getInventory(playerId: number): InventoryItem[] {
    try {
      const user_id = exports.vRP.getUserId(playerId);
      if (!user_id) return [];

      const inventory = exports.vRP.getInventory(user_id) || {};
      const items: InventoryItem[] = [];

      for (const [name, amount] of Object.entries(inventory)) {
        items.push({
          name: name,
          label: name,
          amount: amount as number,
        });
      }

      return items;
    } catch (e) {
      log.error(`[vRP] Error getting inventory for player ${playerId}: ${e}`);
      return [];
    }
  }

  addItem(playerId: number, item: string, amount: number, metadata?: any): boolean {
    try {
      const user_id = exports.vRP.getUserId(playerId);
      if (!user_id) return false;

      return exports.vRP.giveInventoryItem(user_id, item, amount);
    } catch (e) {
      log.error(`[vRP] Error adding item to player ${playerId}: ${e}`);
      return false;
    }
  }

  removeItem(playerId: number, item: string, amount: number): boolean {
    try {
      const user_id = exports.vRP.getUserId(playerId);
      if (!user_id) return false;

      return exports.vRP.tryGetInventoryItem(user_id, item, amount);
    } catch (e) {
      log.error(`[vRP] Error removing item from player ${playerId}: ${e}`);
      return false;
    }
  }

  getMoney(playerId: number, type: "cash" | "bank"): number {
    try {
      const user_id = exports.vRP.getUserId(playerId);
      if (!user_id) return 0;

      if (type === "cash") {
        return exports.vRP.getMoney(user_id);
      } else {
        return exports.vRP.getBankMoney(user_id);
      }
    } catch (e) {
      log.error(`[vRP] Error getting money for player ${playerId}: ${e}`);
      return 0;
    }
  }

  setMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    try {
      const user_id = exports.vRP.getUserId(playerId);
      if (!user_id) return;

      // vRP doesn't have a direct set function, use give/remove
      const current = this.getMoney(playerId, type);
      if (current < amount) {
        if (type === "cash") {
          exports.vRP.giveMoney(user_id, amount - current);
        } else {
          exports.vRP.giveBankMoney(user_id, amount - current);
        }
      } else if (current > amount) {
        if (type === "cash") {
          exports.vRP.removeMoney(user_id, current - amount);
        } else {
          exports.vRP.removeBankMoney(user_id, current - amount);
        }
      }
    } catch (e) {
      log.error(`[vRP] Error setting money for player ${playerId}: ${e}`);
    }
  }

  addMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    try {
      const user_id = exports.vRP.getUserId(playerId);
      if (!user_id) return;

      if (type === "cash") {
        exports.vRP.giveMoney(user_id, amount);
      } else {
        exports.vRP.giveBankMoney(user_id, amount);
      }
    } catch (e) {
      log.error(`[vRP] Error adding money to player ${playerId}: ${e}`);
    }
  }

  removeMoney(playerId: number, type: "cash" | "bank", amount: number): boolean {
    try {
      const user_id = exports.vRP.getUserId(playerId);
      if (!user_id) return false;

      if (type === "cash") {
        return exports.vRP.removeMoney(user_id, amount);
      } else {
        return exports.vRP.removeBankMoney(user_id, amount);
      }
    } catch (e) {
      log.error(`[vRP] Error removing money from player ${playerId}: ${e}`);
      return false;
    }
  }

  call(method: string, ...args: any[]): any {
    try {
      return (exports.vRP as any)[method](...args);
    } catch (e) {
      log.error(`[vRP] Error calling method ${method}: ${e}`);
      return null;
    }
  }
}
