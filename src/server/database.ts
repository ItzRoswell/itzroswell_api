const TOKEN_TABLE = "itzroswell_apiTokens";
import { log } from "./logger";

export interface RegisteredPortalToken {
  id: number;
  apiToken: string;
  portalUrl: string;
}

export const initialiseDatabase = async () => {
  const oxmysqlState = GetResourceState("oxmysql");

  if (oxmysqlState !== "started") {
    log.error("[API] oxmysql is not started. Please ensure oxmysql before this resource.");
    return false;
  }

  log.info("[API] oxmysql detected.");

  await exports.oxmysql.query_async(`
    CREATE TABLE IF NOT EXISTS \`${TOKEN_TABLE}\` (
      \`ID\` INT NOT NULL AUTO_INCREMENT,
      \`ApiToken\` VARCHAR(255) NOT NULL,
      \`Url\` LONGTEXT NULL DEFAULT NULL,
      \`CreatedAt\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      \`Active\` BOOLEAN NOT NULL DEFAULT TRUE,
      PRIMARY KEY (\`ID\`),
      UNIQUE KEY \`unique_api_token\` (\`ApiToken\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  log.info(`[API] Database table checked/created: ${TOKEN_TABLE}`);

  try {
    await exports.oxmysql.query_async(`ALTER TABLE \`${TOKEN_TABLE}\` ADD COLUMN \`Url\` LONGTEXT NULL DEFAULT NULL AFTER \`ApiToken\``);
    log.info(`[API] Database column added: ${TOKEN_TABLE}.Url`);
  } catch (error: any) {
    const message = String(error?.message ?? error);

    if (!message.includes("Duplicate column name")) {
      log.error(`[API] Failed to add Url column to ${TOKEN_TABLE}: ${error}`);
      return false;
    }
  }

  await exports.oxmysql.query_async(`ALTER TABLE \`${TOKEN_TABLE}\` MODIFY COLUMN \`Url\` LONGTEXT NULL DEFAULT NULL`);

  return true;
};

export const isValidApiToken = async (token: string): Promise<boolean> => {
  if (!token) {
    return false;
  }

  try {
    const result = await exports.oxmysql.query_async(
      `SELECT 1 FROM \`${TOKEN_TABLE}\` WHERE \`ApiToken\` = ? AND \`Active\` = TRUE LIMIT 1`,
      [token]
    );

    return Array.isArray(result) && result.length > 0;
  } catch (error) {
    log.error(`[API] Failed to validate API token: ${error}`);
    return false;
  }
};

export const deactivateAllApiTokens = async (): Promise<void> => {
  await exports.oxmysql.query_async(
    `UPDATE \`${TOKEN_TABLE}\` SET \`Active\` = FALSE WHERE \`Active\` = TRUE`
  );
};

export const savePortalUrlForToken = async (token: string, portalUrl: string): Promise<boolean> => {
  const result = await exports.oxmysql.query_async(
    `
      UPDATE \`${TOKEN_TABLE}\`
      SET \`Url\` = ?
      WHERE \`ApiToken\` = ? AND \`Active\` = TRUE
      LIMIT 1
    `,
    [portalUrl, token]
  );

  return Boolean(result?.affectedRows);
};

export const deactivateApiToken = async (tokenOrPortalUrl: string): Promise<"deactivated" | "inactive" | "not_found"> => {
  const existing = await exports.oxmysql.query_async(
    `
      SELECT \`ID\`, \`Active\`
      FROM \`${TOKEN_TABLE}\`
      WHERE \`ApiToken\` = ? OR \`Url\` = ?
      LIMIT 1
    `,
    [tokenOrPortalUrl, tokenOrPortalUrl]
  );

  const row = Array.isArray(existing) ? existing[0] : null;

  if (!row) {
    return "not_found";
  }

  if (!row.Active) {
    return "inactive";
  }

  await exports.oxmysql.query_async(
    `
      UPDATE \`${TOKEN_TABLE}\`
      SET \`Active\` = FALSE
      WHERE \`ID\` = ? AND \`Active\` = TRUE
      LIMIT 1
    `,
    [row.ID]
  );

  return "deactivated";
};

export const reactivateApiToken = async (tokenOrPortalUrl: string): Promise<"reactivated" | "active" | "not_found"> => {
  const existing = await exports.oxmysql.query_async(
    `
      SELECT \`ID\`, \`Active\`
      FROM \`${TOKEN_TABLE}\`
      WHERE \`ApiToken\` = ? OR \`Url\` = ?
      LIMIT 1
    `,
    [tokenOrPortalUrl, tokenOrPortalUrl]
  );

  const row = Array.isArray(existing) ? existing[0] : null;

  if (!row) {
    return "not_found";
  }

  if (row.Active) {
    return "active";
  }

  await exports.oxmysql.query_async(
    `
      UPDATE \`${TOKEN_TABLE}\`
      SET \`Active\` = TRUE
      WHERE \`ID\` = ? AND \`Active\` = FALSE
      LIMIT 1
    `,
    [row.ID]
  );

  return "reactivated";
};

export const getActiveRegisteredPortalTokens = async (): Promise<RegisteredPortalToken[]> => {
  const rows = await exports.oxmysql.query_async(
    `
      SELECT \`ID\`, \`ApiToken\`, \`Url\`
      FROM \`${TOKEN_TABLE}\`
      WHERE \`Active\` = TRUE
        AND \`Url\` IS NOT NULL
        AND \`Url\` != ''
    `
  );

  if (!Array.isArray(rows)) {
    return [];
  }

  return rows.map((row: any) => ({
    id: row.ID,
    apiToken: row.ApiToken,
    portalUrl: row.Url,
  }));
};
