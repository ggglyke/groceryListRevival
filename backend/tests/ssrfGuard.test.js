const test = require("node:test");
const assert = require("node:assert/strict");
const { isPublicAddress, parsePublicHttpUrl } = require("../utils/ssrfGuard");

test("adresses privées ou locales refusées", () => {
  for (const ip of [
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "224.0.0.1",
    "::1",
    "::",
    "fe80::1",
    "fc00::1",
    "fd12:3456::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
  ]) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
});

test("adresses publiques acceptées", () => {
  for (const ip of ["8.8.8.8", "172.32.0.1", "151.101.1.69", "2606:4700::1111"]) {
    assert.equal(isPublicAddress(ip), true, ip);
  }
});

test("parsePublicHttpUrl", () => {
  assert.equal(parsePublicHttpUrl("https://exemple.fr/produit").hostname, "exemple.fr");
  assert.equal(parsePublicHttpUrl("ftp://exemple.fr"), null);
  assert.equal(parsePublicHttpUrl("file:///etc/passwd"), null);
  assert.equal(parsePublicHttpUrl("pas une url"), null);
  assert.equal(parsePublicHttpUrl("http://localhost:8080/"), null);
  assert.equal(parsePublicHttpUrl("http://127.0.0.1/"), null);
  assert.equal(parsePublicHttpUrl("http://[::1]/"), null);
  assert.equal(parsePublicHttpUrl("http://user:pass@exemple.fr/"), null);
  assert.equal(parsePublicHttpUrl("http://exemple.fr:22/"), null);
  assert.equal(parsePublicHttpUrl("http://imprimante.local/"), null);
  assert.equal(parsePublicHttpUrl("https://exemple.fr:443/p").hostname, "exemple.fr");
});
