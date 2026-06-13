const { execSync } = require('child_process');

// If VITE_API_URL is already defined, keep it.
// Otherwise, check if RENDER_EXTERNAL_URL is available to construct the endpoint.
// If both are undefined, we leave VITE_API_URL unset so the frontend falls back dynamically to the browser's current origin (window.location.origin).
if (!process.env.VITE_API_URL) {
  if (process.env.RENDER_EXTERNAL_URL) {
    process.env.VITE_API_URL = `${process.env.RENDER_EXTERNAL_URL}/api`;
    console.log(`[BUILD] Constructing VITE_API_URL from RENDER_EXTERNAL_URL: ${process.env.VITE_API_URL}`);
  } else {
    console.log('[BUILD] No VITE_API_URL or RENDER_EXTERNAL_URL provided. Frontend will resolve API endpoint dynamically in the browser.');
  }
} else {
  console.log(`[BUILD] Using provided VITE_API_URL: ${process.env.VITE_API_URL}`);
}

console.log('[BUILD] Starting frontend build...');

try {
  execSync('cd frontend && npm install --include=dev && npm run build', { stdio: 'inherit' });
  console.log('[BUILD] Frontend build completed successfully.');
} catch (error) {
  console.error('[BUILD] Frontend build failed:', error.message);
  process.exit(1);
}
