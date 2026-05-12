/**
 * Framework abstraction types
 * Defines the interface that all framework implementations must follow
 */

export type FrameworkType = "qbx" | "qbcore" | "esx" | "vrp" | "custom";

export interface PlayerData {
  id: number;
  name: string;
  citizenid?: string;
  identifier?: string;
  [key: string]: any;
}

export interface InventoryItem {
  name: string;
  label: string;
  amount: number;
  [key: string]: any;
}

export interface FrameworkCallbacks {
  onPlayerLoaded?: (playerId: number) => void;
  onPlayerUnload?: (playerId: number) => void;
}

export interface IFramework {
  type: FrameworkType;
  isReady: boolean;
  
  // Player methods
  getPlayer(playerId: number): PlayerData | null;
  getAllPlayers(): PlayerData[];
  getPlayerByName(name: string): PlayerData | null;
  getPlayerByIdentifier?(identifier: string): PlayerData | null | Promise<PlayerData | null>;
  getPlayerByCitizenId?(citizenid: string): PlayerData | null | Promise<PlayerData | null>;
  
  // Inventory methods
  getInventory(playerId: number): InventoryItem[];
  addItem(playerId: number, item: string, amount: number, metadata?: any): boolean;
  removeItem(playerId: number, item: string, amount: number): boolean;
  
  // Money methods
  getMoney(playerId: number, type: "cash" | "bank"): number;
  setMoney(playerId: number, type: "cash" | "bank", amount: number): void;
  addMoney(playerId: number, type: "cash" | "bank", amount: number): void;
  removeMoney(playerId: number, type: "cash" | "bank", amount: number): boolean;
  
  // Generic method to call framework-specific functions
  call(method: string, ...args: any[]): any;
}
