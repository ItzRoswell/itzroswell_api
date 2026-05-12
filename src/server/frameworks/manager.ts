import { IFramework, FrameworkType } from "./types";
import { QBXFramework } from "./qbx";
import { QBCoreFramework } from "./qbcore";
import { ESXFramework } from "./esx";
import { VRPFramework } from "./vrp";
import { CustomFramework } from "./custom";
import { log } from "../logger";

/**
 * Framework Manager
 * Detects available frameworks and provides a unified interface
 */
export class FrameworkManager {
  private static instance: FrameworkManager;
  private framework: IFramework | null = null;
  private detectedFramework: FrameworkType | null = null;

  private constructor() {}

  static getInstance(): FrameworkManager {
    if (!FrameworkManager.instance) {
      FrameworkManager.instance = new FrameworkManager();
    }
    return FrameworkManager.instance;
  }

  /**
   * Auto-detect and initialize the appropriate framework
   * Priority: QBX > QBCore > ESX > vRP > Custom
   */
  detect(): IFramework {
    if (this.framework) {
      return this.framework;
    }

    log.info("[FrameworkManager] Detecting framework...");

    // Try QBX first
    if (GetResourceState("qbx_core") === "started") {
      this.detectedFramework = "qbx";
      this.framework = new QBXFramework();
      if (this.framework.isReady) {
        log.info("[FrameworkManager] Using QBX framework");
        return this.framework;
      }
    }

    // Try QBCore
    if (GetResourceState("qb-core") === "started") {
      this.detectedFramework = "qbcore";
      this.framework = new QBCoreFramework();
      if (this.framework.isReady) {
        log.info("[FrameworkManager] Using QBCore framework");
        return this.framework;
      }
    }

    // Try ESX
    if (GetResourceState("es_extended") === "started") {
      this.detectedFramework = "esx";
      this.framework = new ESXFramework();
      if (this.framework.isReady) {
        log.info("[FrameworkManager] Using ESX framework");
        return this.framework;
      }
    }

    // Try vRP
    if (GetResourceState("vRP") === "started") {
      this.detectedFramework = "vrp";
      this.framework = new VRPFramework();
      if (this.framework.isReady) {
        log.info("[FrameworkManager] Using vRP framework");
        return this.framework;
      }
    }

    // Fallback to custom
    log.warn("[FrameworkManager] No framework detected, using Custom fallback");
    this.detectedFramework = "custom";
    this.framework = new CustomFramework();
    return this.framework;
  }

  /**
   * Force a specific framework
   */
  setFramework(type: FrameworkType): IFramework {
    switch (type) {
      case "qbx":
        this.framework = new QBXFramework();
        break;
      case "qbcore":
        this.framework = new QBCoreFramework();
        break;
      case "esx":
        this.framework = new ESXFramework();
        break;
      case "vrp":
        this.framework = new VRPFramework();
        break;
      case "custom":
        this.framework = new CustomFramework();
        break;
      default:
        log.error(`[FrameworkManager] Unknown framework type: ${type}`);
        return this.framework || this.detect();
    }

    this.detectedFramework = type;
    log.info(`[FrameworkManager] Framework set to ${type}`);
    return this.framework;
  }

  /**
   * Get current framework instance
   */
  getFramework(): IFramework {
    if (!this.framework || !this.framework.isReady) {
      if (this.framework && !this.framework.isReady) {
        log.warn("[FrameworkManager] Current framework is not ready, re-detecting...");
      }
      this.detect();
    }
    return this.framework!;
  }

  /**
   * Get detected framework type
   */
  getDetectedFramework(): FrameworkType | null {
    return this.detectedFramework;
  }

  /**
   * Check if a framework is ready
   */
  isReady(): boolean {
    return this.framework?.isReady ?? false;
  }
}

// Export singleton instance
export const frameworkManager = FrameworkManager.getInstance();
