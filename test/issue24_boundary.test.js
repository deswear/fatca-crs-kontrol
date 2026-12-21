"use strict";

var assert = require("assert");
var E = require("../lib/engine");
var TinRules = require("../lib/tin-rules");

function runIssue24BoundaryTests(testFn) {
  var t = testFn || function (name, fn) { fn(); };

  t("tin-rules country check boundary inputs", function () {
    assert.strictEqual(TinRules.tinCountryCheck(null, "123456789"), null);
    assert.strictEqual(TinRules.tinCountryCheck("", "123456789"), null);
    assert.strictEqual(TinRules.tinCountryCheck("INVALID", "123456789"), null);
    assert.strictEqual(TinRules.tinCountryCheck("TR", "10000000146"), null);
    assert.strictEqual(TinRules.tinCountryCheck("US", "123-45-6789").ok, true);
    assert.strictEqual(TinRules.tinCountryCheck("US", "12345").ok, false);
    assert.strictEqual(E.tinDogrula("US", "000-00-0000"), "hata");
    assert.strictEqual(TinRules.tinCountryCheck("DE", "65929970489").ok, true);
  });

  t("engine tin validation functions null/empty edge cases", function () {
    assert.strictEqual(E.deTinGecerli(null), false);
    assert.strictEqual(E.deTinGecerli(""), false);
    assert.strictEqual(E.nlTinGecerli("   "), false);
    assert.strictEqual(E.gbTinGecerli(null), false);
    assert.strictEqual(E.frTinGecerli(""), false);
    assert.strictEqual(E.azTinGecerli(null), false);
    assert.strictEqual(E.ruTinGecerli(null), false);
    assert.strictEqual(E.uaTinGecerli(null), false);
  });

  t("engine tinYerTutucu and tinDogrula boundary tests", function () {
    assert.strictEqual(E.tinYerTutucu(""), false);
    assert.strictEqual(E.tinYerTutucu(null), false);
    assert.strictEqual(E.tinYerTutucu("0000000000"), true);
    assert.strictEqual(E.tinYerTutucu("999999999"), true);
    assert.strictEqual(E.tinYerTutucu("N/A"), true);
    assert.strictEqual(E.tinDogrula("US", "123-45-6789"), "ok");
    assert.strictEqual(E.tinDogrula("TR", "0000000000"), "hata");
    assert.strictEqual(E.tinDogrula("DE", "invalid_tin"), "hata");
  });
}

if (require.main === module) {
  runIssue24BoundaryTests();
}

module.exports = runIssue24BoundaryTests;
