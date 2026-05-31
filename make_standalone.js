import fs from 'fs';
import path from 'path';

const PKG_PATH = path.join(process.cwd(), 'package.json');
const VITE_CONFIG_PATH = path.join(process.cwd(), 'vite.config.ts');

function updatePackageJson() {
  const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf-8'));

  // Remove Replit devDependency plugins
  delete pkg.devDependencies['@replit/vite-plugin-cartographer'];
  delete pkg.devDependencies['@replit/vite-plugin-dev-banner'];
  delete pkg.devDependencies['@replit/vite-plugin-runtime-error-modal'];

  // Map remaining "catalog:" to standard stable versions
  const catalogMap = {
    "@tanstack/react-query": "^5.0.0",
    "@types/node": "^20.0.0",
    "@types/react": "^18.3.1",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.1",
    "framer-motion": "^11.3.0",
    "lucide-react": "^0.435.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "tailwind-merge": "^2.5.2",
    "vite": "^5.4.0",
    "zod": "^3.23.0"
  };

  for (const [dep, version] of Object.entries(pkg.devDependencies)) {
    if (version === 'catalog:') {
      if (catalogMap[dep]) {
        pkg.devDependencies[dep] = catalogMap[dep];
      } else {
        pkg.devDependencies[dep] = '*';
      }
    }
  }

  for (const [dep, version] of Object.entries(pkg.dependencies || {})) {
    if (version === 'catalog:') {
      if (catalogMap[dep]) {
        pkg.dependencies[dep] = catalogMap[dep];
      } else {
        pkg.dependencies[dep] = '*';
      }
    }
  }

  fs.writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2));
  console.log('package.json updated for standalone operation without Replit dependencies.');
}

function updateViteConfig() {
  let content = fs.readFileSync(VITE_CONFIG_PATH, 'utf-8');

  // Remove Replit imports
  content = content.replace(/import runtimeErrorOverlay from "@replit\/vite-plugin-runtime-error-modal";\r?\n?/g, '');
  
  // Remove runtimeErrorOverlay() invocation
  content = content.replace(/runtimeErrorOverlay\(\),?\r?\n?/g, '');

  // Remove dynamic cartographer and dev-banner imports
  const replitPluginSectionRegex = /\.\.\.\(process\.env\.NODE_ENV !== "production"[^]*?:\s*\[\]\),?/g;
  content = content.replace(replitPluginSectionRegex, '');

  fs.writeFileSync(VITE_CONFIG_PATH, content);
  console.log('vite.config.ts updated to remove Replit-specific plugins.');
}

updatePackageJson();
updateViteConfig();
