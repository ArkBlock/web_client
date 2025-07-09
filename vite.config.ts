import tailwindcss from "@tailwindcss/vite";
import devtoolsJson from "vite-plugin-devtools-json";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [sveltekit(), tailwindcss(), devtoolsJson()],

  server: {
    host: "127.0.0.1",
    allowedHosts: ["dev.bit41.net"],
    port: 3000,

    proxy: {
      "/api": {
        target: "https://api-dev.bit41.net",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),

        configure(proxy, options) {
          proxy.on("proxyRes", (proxyRes, req, res) => {
            const sc = proxyRes.headers["set-cookie"];
            if (Array.isArray(sc)) {
              proxyRes.headers["set-cookie"] = sc.map((sc) => {
                return sc
                  .split(";")
                  .filter((v) => v.trim().toLowerCase() !== "secure")
                  .join("; ");
              });
            }
          });
        }
      }
    }
  }
});
