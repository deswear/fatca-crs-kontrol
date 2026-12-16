"use strict";

var assert = require("assert");
var E = require("../lib/engine");

function runBoundaryTests(testFn) {
  testFn("Pure helper string & XML boundary inputs", function () {
    assert.strictEqual(E.ulkeCoz(null), null);
    assert.strictEqual(E.ulkeCoz(""), null);
    assert.strictEqual(E.ulkeCoz("   "), null);
    assert.strictEqual(E.ulkeCoz("U\u200bS"), "US");
    assert.strictEqual(E.ulkeCoz("__proto__"), null);
    assert.strictEqual(E.ulkeCoz("constructor"), null);
    assert.strictEqual(E.xmlEsc(null), "");
    assert.strictEqual(E.xmlEsc(undefined), "");
    assert.strictEqual(E.xmlEsc("a & b < c > d \" e ' f"), "a &amp; b &lt; c &gt; d &quot; e &apos; f");
    assert.strictEqual(E.xmlEsc("Test\x00Str"), "TestStr");
    assert.strictEqual(E.excelSafe(null), "");
    assert.strictEqual(E.excelSafe(" =SUM(1,2)"), "' =SUM(1,2)");
    assert.strictEqual(E.excelSafe("\t+cmd"), "'\t+cmd");
  });

  testFn("CSV parser & screening edge cases", function () {
    assert.deepStrictEqual(E.parseCsv(""), []);
    assert.deepStrictEqual(E.parseCsv("   \n  \n"), []);
    var parsed = E.parseCsv('a,"b,c",d\n1,"2\n3",4');
    assert.strictEqual(parsed.length, 2);
    assert.strictEqual(parsed[0][1], "b,c");
    assert.strictEqual(parsed[1][1], "2\n3");
    var res = E.screenCsv("");
    assert.strictEqual(res.error, "Dosya boş.");
    var res2 = E.screenCsv("   \n ");
    assert.strictEqual(res2.error, "Dosya boş.");
  });

  testFn("Controlling persons parser & state diffing edge cases", function () {
    assert.deepStrictEqual(E.parseControllingPersons(""), []);
    assert.deepStrictEqual(E.parseControllingPersons(null), []);
    var diffs = E.diffCaseStates(null, { tin1: "12345678901", batchCsv: "ignored", status: "val" });
    assert.strictEqual(diffs.length, 2);
    var tinDiff = diffs.find(function (d) { return d.field === "tin1"; });
    assert.ok(tinDiff && tinDiff.before === "" && tinDiff.after === "***");
    var batchDiff = diffs.find(function (d) { return d.field === "batchCsv"; });
    assert.strictEqual(batchDiff, undefined);
    var statusDiff = diffs.find(function (d) { return d.field === "status"; });
    assert.ok(statusDiff && statusDiff.before === "" && statusDiff.after === "val");
  });
}

module.exports = runBoundaryTests;
