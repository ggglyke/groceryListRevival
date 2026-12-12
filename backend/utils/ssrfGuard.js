/**
 * Protection SSRF : n'autorise que les URL http(s) publiques, sur les ports
 * standard, et uniquement vers des adresses IP publiques.
 */
const net = require("net");

const blocked = new net.BlockList();
[
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
].forEach(([addr, prefix]) => blocked.addSubnet(addr, prefix, "ipv4"));
[
  ["::", 96], // non spécifiée, loopback, IPv4-compatible
  ["64:ff9b::", 96], // NAT64
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
].forEach(([addr, prefix]) => blocked.addSubnet(addr, prefix, "ipv6"));

// "::ffff:7f00:1" ou "::ffff:127.0.0.1" -> "127.0.0.1"
const mappedIpv4 = (ip) => {
  const m = /^::ffff:(.+)$/i.exec(ip);
  if (!m) return null;
  if (net.isIPv4(m[1])) return m[1];
  const hex = /^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(m[1]);
  if (!hex) return null;
  const hi = parseInt(hex[1], 16);
  const lo = parseInt(hex[2], 16);
  return [hi >> 8, hi & 255, lo >> 8, lo & 255].join(".");
};

const isPublicAddress = (ip) => {
  const family = net.isIP(ip);
  if (family === 4) return !blocked.check(ip, "ipv4");
  if (family === 6) {
    const v4 = mappedIpv4(ip);
    if (v4) return isPublicAddress(v4);
    return !blocked.check(ip, "ipv6");
  }
  return false;
};

const BLOCKED_HOST_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home.arpa"];

/**
 * Retourne l'objet URL si l'adresse est acceptable, sinon null.
 * Les noms de domaine sont revérifiés à la résolution DNS (voir linkPreview.service).
 */
const parsePublicHttpUrl = (input) => {
  let url;
  try {
    url = new URL(String(input).trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  if (url.port !== "") return null;

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!host || host === "localhost") return null;
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) return null;
  if (net.isIP(host) && !isPublicAddress(host)) return null;
  if (!net.isIP(host) && !host.includes(".")) return null;

  return url;
};

module.exports = { isPublicAddress, parsePublicHttpUrl };
