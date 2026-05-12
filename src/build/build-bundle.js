const esbuild = require("esbuild");

const IS_WATCH_MODE = process.env.IS_WATCH_MODE;

const TARGET_ENTRIES = [
  {
    target: "node16",
    entryPoints: ["server/server.ts"],
    platform: "node",
    outfile: "../files/server.js",
    tsconfig: "server/tsconfig.json", // 🔥 IMPORTANT FIX
  },
];

const buildBundle = async () => {
  try {
    const baseOptions = {
      logLevel: "info",
      bundle: true,
      charset: "utf8",
      minifyWhitespace: true,
      absWorkingDir: process.cwd(),
      sourcemap: true,
    };

    for (const targetOpts of TARGET_ENTRIES) {
      const mergedOpts = { ...baseOptions, ...targetOpts };

      if (IS_WATCH_MODE) {
        const ctx = await esbuild.context(mergedOpts);

        await ctx.watch();

        console.log(
          `[ESBuild Watch] Watching ${targetOpts.entryPoints[0]}...`
        );
      } else {
        const result = await esbuild.build(mergedOpts);

        if (result.errors.length) {
          console.error(
            `[ESBuild] Bundle failed with ${result.errors.length} errors`
          );
          process.exit(1);
        }
      }
    }
  } catch (e) {
    console.log("[ESBuild] Build failed with error");
    console.error(e);
    process.exit(1);
  }
};

buildBundle().catch(() => process.exit(1));