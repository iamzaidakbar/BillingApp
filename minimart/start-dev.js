#!/usr/bin/env node

const { spawn } = require("child_process");
const http = require("http");
const path = require("path");

const BACKEND_PORT = process.env.BACKEND_PORT || 4000;
const BACKEND_URL = `http://localhost:${BACKEND_PORT}`;
const MAX_RETRIES = 30;
const RETRY_DELAY = 1000; // 1 second

console.log("🚀 Starting development servers...\n");

// Function to check if backend is ready
function checkBackendReady(retries = 0) {
  return new Promise((resolve, reject) => {
    if (retries >= MAX_RETRIES) {
      reject(new Error(`Backend failed to start after ${MAX_RETRIES} retries`));
      return;
    }

    const req = http.get(`${BACKEND_URL}/api/health`, (res) => {
      if (res.statusCode === 200) {
        console.log("\n✅ Backend is ready!\n");
        resolve();
      } else {
        setTimeout(
          () =>
            checkBackendReady(retries + 1)
              .then(resolve)
              .catch(reject),
          RETRY_DELAY
        );
      }
    });

    req.on("error", () => {
      // Server not ready yet, retry
      if (retries === 0) {
        process.stdout.write("⏳ Waiting for backend to start");
      } else {
        process.stdout.write(".");
      }
      setTimeout(
        () =>
          checkBackendReady(retries + 1)
            .then(resolve)
            .catch(reject),
        RETRY_DELAY
      );
    });

    req.setTimeout(500, () => {
      req.destroy();
      if (retries === 0) {
        process.stdout.write("⏳ Waiting for backend to start");
      } else {
        process.stdout.write(".");
      }
      setTimeout(
        () =>
          checkBackendReady(retries + 1)
            .then(resolve)
            .catch(reject),
        RETRY_DELAY
      );
    });
  });
}

// Start backend
console.log("📦 Starting backend server...");
const backendPath = path.join(__dirname, "backend");
const backend = spawn("npm", ["run", "dev"], {
  cwd: backendPath,
  stdio: "inherit",
  shell: true,
});

backend.on("error", (error) => {
  console.error("❌ Failed to start backend:", error);
  process.exit(1);
});

backend.on("exit", (code) => {
  if (code !== 0 && code !== null) {
    console.error(`❌ Backend exited with code ${code}`);
    process.exit(code);
  }
});

// Wait for backend to be ready, then start frontend
checkBackendReady()
  .then(() => {
    console.log("🎨 Starting frontend server...\n");

    const frontendPath = path.join(__dirname, "frontend");
    const frontend = spawn("npm", ["run", "dev"], {
      cwd: frontendPath,
      stdio: "inherit",
      shell: true,
    });

    frontend.on("error", (error) => {
      console.error("❌ Failed to start frontend:", error);
      process.exit(1);
    });

    frontend.on("exit", (code) => {
      if (code !== 0 && code !== null) {
        console.error(`❌ Frontend exited with code ${code}`);
        process.exit(code);
      }
    });

    // Handle process termination
    process.on("SIGINT", () => {
      console.log("\n\n🛑 Shutting down servers...");
      backend.kill();
      frontend.kill();
      process.exit(0);
    });

    process.on("SIGTERM", () => {
      console.log("\n\n🛑 Shutting down servers...");
      backend.kill();
      frontend.kill();
      process.exit(0);
    });
  })
  .catch((error) => {
    console.error("\n❌ Error:", error.message);
    backend.kill();
    process.exit(1);
  });
