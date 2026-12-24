const REQUIRED = [22, 12];

const [major, minor] = process.versions.node.split('.').map(Number);
const isSupported = major > REQUIRED[0] || (major === REQUIRED[0] && minor >= REQUIRED[1]);

if (!isSupported) {
  console.error(`CloudOps needs Node.js ${REQUIRED.join('.')} or newer. This computer has ${process.versions.node}.`);
  console.error('Install the current version from https://nodejs.org, open a new terminal and try again.');
  process.exitCode = 1;
}
