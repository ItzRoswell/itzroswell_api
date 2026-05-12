import { IFramework, PlayerData, InventoryItem, FrameworkType } from "./types";
import { log } from "../logger";

/**
 * Custom Framework Implementation
 * Serves as a fallback/template for custom framework implementations
 * Override methods as needed for your custom framework
 */
export class CustomFramework implements IFramework {
  type: FrameworkType = "custom";
  isReady: boolean = false;
  private frameworkName: string = "custom";

  constructor(frameworkName: string = "custom") {
    this.frameworkName = frameworkName;
    this.initialize();
  }

  private initialize(): void {
    this.isReady = true;
    log.info(`[Framework] Custom framework "${this.frameworkName}" initialized`);
  }

  getPlayer(playerId: number): PlayerData | null {
    log.warn(`[Custom] getPlayer not implemented for ${this.frameworkName}`);
    return null;
  }

  getAllPlayers(): PlayerData[] {
    const players: PlayerData[] = [];
    for (let i = 0; i < GetNumPlayerIndices(); i++) {
      const playerHandle = GetPlayerFromIndex(i);
      const playerId = parseInt(playerHandle);
      players.push({
        id: playerId,
        name: GetPlayerName(playerHandle) || "Unknown",
      });
    }
    return players;
  }

  getPlayerByName(name: string): PlayerData | null {
    log.warn(`[Custom] getPlayerByName not implemented for ${this.frameworkName}`);
    return null;
  }

  getPlayerByIdentifier(identifier: string): PlayerData | null {
    log.warn(`[Custom] getPlayerByIdentifier not implemented for ${this.frameworkName}`);
    return this.getAllPlayers().find((player) => player.identifier === identifier) || null;
  }

  getPlayerByCitizenId(citizenid: string): PlayerData | null {
    log.warn(`[Custom] getPlayerByCitizenId not implemented for ${this.frameworkName}`);
    return this.getAllPlayers().find((player) => player.citizenid === citizenid) || null;
  }

  getInventory(playerId: number): InventoryItem[] {
    log.warn(`[Custom] getInventory not implemented for ${this.frameworkName}`);
    return [];
  }

  addItem(playerId: number, item: string, amount: number, metadata?: any): boolean {
    log.warn(`[Custom] addItem not implemented for ${this.frameworkName}`);
    return false;
  }

  removeItem(playerId: number, item: string, amount: number): boolean {
    log.warn(`[Custom] removeItem not implemented for ${this.frameworkName}`);
    return false;
  }

  getMoney(playerId: number, type: "cash" | "bank"): number {
    log.warn(`[Custom] getMoney not implemented for ${this.frameworkName}`);
    return 0;
  }

  setMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    log.warn(`[Custom] setMoney not implemented for ${this.frameworkName}`);
  }

  addMoney(playerId: number, type: "cash" | "bank", amount: number): void {
    log.warn(`[Custom] addMoney not implemented for ${this.frameworkName}`);
  }

  removeMoney(playerId: number, type: "cash" | "bank", amount: number): boolean {
    log.warn(`[Custom] removeMoney not implemented for ${this.frameworkName}`);
    return false;
  }

  call(method: string, ...args: any[]): any {
    log.warn(`[Custom] call("${method}") not implemented for ${this.frameworkName}`);
    return null;
  }
}
