const RESOURCE_NAME = GetCurrentResourceName();

const formatMessage = (level: string, message: string) => {
    let color = "";
    if(level === "success") {
        color = "^2"; // Green
    } else if(level === "error") {
        color = "^1"; // Red
    } else if(level === "warn") {
        color = "^3"; // Yellow
    } else if(level === "debug") {
        color = "^6"; // Cyan
    } else {
        color = "^7"; // Default
    }
  return `[${RESOURCE_NAME}] [${color}${level.toUpperCase()}^7] ${message}`;
};

export const log = {
  debug: (message: string) => {
    console.log(formatMessage("debug", message));
  },

  info: (message: string) => {
    console.log(formatMessage("info", message));
  },

  warn: (message: string) => {
    console.warn(formatMessage("warn", message));
  },

  error: (message: string, error?: unknown) => {
    console.error(formatMessage("error", message));

    if (error) {
      console.error(error);
    }
  },

  success: (message: string) => {
    console.log(formatMessage("success", message));
  },
};