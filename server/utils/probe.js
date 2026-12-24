import dns from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const PRIVATE_RANGES = [
  ['0.0.0.0', 8, 'ipv4'],
  ['10.0.0.0', 8, 'ipv4'],
  ['100.64.0.0', 10, 'ipv4'],
  ['127.0.0.0', 8, 'ipv4'],
  ['169.254.0.0', 16, 'ipv4'],
  ['172.16.0.0', 12, 'ipv4'],
  ['192.0.0.0', 24, 'ipv4'],
  ['192.168.0.0', 16, 'ipv4'],
  ['198.18.0.0', 15, 'ipv4'],
  ['224.0.0.0', 3, 'ipv4'],
  ['::', 96, 'ipv6'],
  ['64:ff9b::', 96, 'ipv6'],
  ['2002::', 16, 'ipv6'],
  ['fc00::', 7, 'ipv6'],
  ['fe80::', 10, 'ipv6'],
  ['ff00::', 8, 'ipv6'],
];

const privateAddresses = new net.BlockList();
for (const range of PRIVATE_RANGES) privateAddresses.addSubnet(...range);

const ERROR_MESSAGES = {
  ECONNREFUSED: 'Connection refused',
  ECONNRESET: 'Connection closed by the server',
  ENOTFOUND: 'Address not found',
  EAI_AGAIN: 'Address lookup failed',
  CERT_HAS_EXPIRED: 'Security certificate has expired',
  PRIVATE_ADDRESS: 'Private network addresses are not allowed',
};

export function isPrivateAddress(address) {
  return privateAddresses.check(address, net.isIPv6(address) ? 'ipv6' : 'ipv4');
}

function privateAddressError() {
  return Object.assign(new Error('Private address'), { code: 'PRIVATE_ADDRESS' });
}

function publicOnlyLookup(hostname, options, callback) {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (addresses.some(({ address }) => isPrivateAddress(address))) {
      return callback(privateAddressError());
    }
    if (options.all) return callback(null, addresses);
    return callback(null, addresses[0].address, addresses[0].family);
  });
}

function requestStatus(url, { allowPrivate, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (!allowPrivate && net.isIP(host) && isPrivateAddress(host)) {
      reject(privateAddressError());
      return;
    }
    const { get } = url.protocol === 'https:' ? https : http;
    const request = get(
      url,
      {
        agent: false,
        headers: { 'User-Agent': 'CloudOps-Monitor/1.0' },
        signal: AbortSignal.timeout(timeoutMs),
        ...(!allowPrivate && { lookup: publicOnlyLookup }),
      },
      (response) => {
        resolve(response.statusCode);
        response.destroy();
      },
    );
    request.on('error', reject);
  });
}

function describeError(error) {
  if (error.name === 'AbortError' || error.name === 'TimeoutError') return 'No response in time';
  return ERROR_MESSAGES[error.code] ?? 'Connection failed';
}

export async function probe(address, options) {
  const startedAt = performance.now();
  const elapsed = () => Math.round(performance.now() - startedAt);
  try {
    const statusCode = await requestStatus(new URL(address), options);
    const healthy = statusCode < 400;
    return {
      healthy,
      statusCode,
      responseMs: elapsed(),
      error: healthy ? null : `Responded with HTTP ${statusCode}`,
    };
  } catch (error) {
    return { healthy: false, statusCode: null, responseMs: elapsed(), error: describeError(error) };
  }
}
