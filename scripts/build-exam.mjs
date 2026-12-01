import { execSync } from 'node:child_process';

const env = {
  ...process.env,
  VITE_EXAM_EDITION: 'true',
};

execSync('npx tsc -b && npx vite build', {
  stdio: 'inherit',
  env,
});
