"use strict";

var cp = require("child_process");
var fs = require("fs");
var path = require("path");
var E = require("../lib/engine");

var TODAY = "2026-12-08";

function clean(over) {
  return Object.assign({
    ad_soyad: "Test Musteri",
    musteri_tipi: "G",
    vatandaslik: "TR",
    dogum_ulkesi: "TR",
    ikamet_adresi_ulke: "TR",
    posta_adresi_ulke: "TR",
    telefon_1: "+90 532 000 00 01",
    mukimlik_ulke_1: "TR",
    tin_1: "10000000146",
    ozbeyan_tarihi: "01.03.2026"
  }, over || {});
}

function ids(over) {
  return E.evaluateRow(clean(over), { today: TODAY }).findings.map(function (f) { return f.id; });
}

function hasAll(arr, need) {
  return need.every(function (x) { return arr.indexOf(x) !== -1; });
}

function hasNone(arr, ban) {
  return ban.every(function (x) { return arr.indexOf(x) === -1; });
}

var CASES = [
  // 1. Unicode / Zero-Width Bypass (5)
  {
    id: "ZW-01",
    category: "unicode_bypass",
    desc: "ulkeCoz strips zero-width and BOM around US",
    run: function () { return E.ulkeCoz("U\u200bS") === "US" && E.ulkeCoz("\ufeffUS") === "US"; }
  },
  {
    id: "ZW-02",
    category: "unicode_bypass",
    desc: "Dual citizenship with U\\u200cS triggers F01+F11",
    run: function () { return hasAll(ids({ vatandaslik: "TR, U\u200cS" }), ["F01", "F11"]); }
  },
  {
    id: "ZW-03",
    category: "unicode_bypass",
    desc: "US phone with zero-width space triggers F05+F11",
    run: function () { return hasAll(ids({ telefon_1: "+1\u200b 212 555 0199" }), ["F05", "F11"]); }
  },
  {
    id: "ZW-04",
    category: "unicode_bypass",
    desc: "TCKN with invisible chars stays valid and clean",
    run: function () {
      return E.tcknGecerli("10000000146\u200b") === true && ids({ tin_1: "10000000146\ufeff" }).length === 0;
    }
  },
  {
    id: "ZW-05",
    category: "unicode_bypass",
    desc: "Declaration date with invisible chars does not raise C19",
    run: function () { return hasNone(ids({ ozbeyan_tarihi: "01.03.2026\u200b" }), ["C19"]); }
  },

  // 2. US Territories (7)
  {
    id: "UST-01",
    category: "us_territories",
    desc: "ulkeCoz resolves PR/GU/VI/AS/MP territory names",
    run: function () {
      return E.ulkeCoz("Puerto Rico") === "PR" &&
        E.ulkeCoz("Porto Riko") === "PR" &&
        E.ulkeCoz("Guam") === "GU" &&
        E.ulkeCoz("ABD Virjin Adaları") === "VI" &&
        E.ulkeCoz("American Samoa") === "AS" &&
        E.ulkeCoz("Northern Mariana Islands") === "MP";
    }
  },
  {
    id: "UST-02",
    category: "us_territories",
    desc: "Birth country PR triggers F02+F11",
    run: function () { return hasAll(ids({ dogum_ulkesi: "PR" }), ["F02", "F11"]); }
  },
  {
    id: "UST-03",
    category: "us_territories",
    desc: "Residence country GU triggers F03+F11",
    run: function () { return hasAll(ids({ ikamet_adresi_ulke: "GU" }), ["F03", "F11"]); }
  },
  {
    id: "UST-04",
    category: "us_territories",
    desc: "Mailing country VI triggers F04+F11",
    run: function () { return hasAll(ids({ posta_adresi_ulke: "VI" }), ["F04", "F11"]); }
  },
  {
    id: "UST-05",
    category: "us_territories",
    desc: "Citizenship PR triggers F01+F11",
    run: function () { return hasAll(ids({ vatandaslik: "PR" }), ["F01", "F11"]); }
  },
  {
    id: "UST-06",
    category: "us_territories",
    desc: "Attorney/POA address MP triggers F07+F11",
    run: function () { return hasAll(ids({ vekil_imza_yetkilisi_adres_ulke: "MP" }), ["F07", "F11"]); }
  },
  {
    id: "UST-07",
    category: "us_territories",
    desc: "Birth country 'Porto Riko' resolves and triggers F02+F11",
    run: function () { return hasAll(ids({ dogum_ulkesi: "Porto Riko" }), ["F02", "F11"]); }
  },

  // 3. NANP Canada vs US Phone Separation (4)
  {
    id: "NANP-01",
    category: "nanp_separation",
    desc: "Toronto +1 416 resolves strictly to CA",
    run: function () {
      var s = E.telefonUlkeleri("+1 416 555 0199");
      return Boolean(s && s.size === 1 && s.has("CA"));
    }
  },
  {
    id: "NANP-02",
    category: "nanp_separation",
    desc: "Toronto +1 416 triggers C06 without false US F05/F11",
    run: function () {
      var out = ids({ telefon_1: "+1 416 555 0199" });
      return hasAll(out, ["C06"]) && hasNone(out, ["F05", "F11"]);
    }
  },
  {
    id: "NANP-03",
    category: "nanp_separation",
    desc: "Montreal +1 514 triggers C06 without false US F05",
    run: function () {
      var out = ids({ telefon_1: "+1 514 555 0199" });
      return hasAll(out, ["C06"]) && hasNone(out, ["F05", "F11"]);
    }
  },
  {
    id: "NANP-04",
    category: "nanp_separation",
    desc: "NY +1 212 and PR +1 787 still trigger F05+F11",
    run: function () {
      return hasAll(ids({ telefon_1: "+1 212 555 0199" }), ["F05", "F11"]) &&
        hasAll(ids({ telefon_1: "+1 787 555 0199" }), ["F05", "F11"]);
    }
  },

  // 4. Date, US TIN, Security & PII Invariants (6)
  {
    id: "INV-01",
    category: "invariants",
    desc: "Invalid/future dates trigger C19",
    run: function () {
      return hasAll(ids({ ozbeyan_tarihi: "31.02.2026" }), ["C19"]) &&
        hasAll(ids({ ozbeyan_tarihi: "29.02.2025" }), ["C19"]) &&
        hasAll(ids({ ozbeyan_tarihi: "01.01.2028" }), ["C19"]);
    }
  },
  {
    id: "INV-02",
    category: "invariants",
    desc: "US TIN SSN/ITIN boundaries are strictly validated",
    run: function () {
      return E.usTinTur("912-66-1234") === null &&
        E.usTinTur("912-89-1234") === null &&
        E.usTinTur("912-93-1234") === null &&
        E.usTinTur("912-70-0000") === null &&
        E.usTinTur("123-45-0000") === null &&
        E.usTinTur("912-50-1234") === "ITIN";
    }
  },
  {
    id: "INV-03",
    category: "invariants",
    desc: "xmlEsc strips control chars and escapes XML entities",
    run: function () {
      return E.xmlEsc("Test\x00<tag>&\"'") === "Test&lt;tag&gt;&amp;&quot;&apos;";
    }
  },
  {
    id: "INV-04",
    category: "invariants",
    desc: "excelSafe neutralizes leading space and tab formula prefixes",
    run: function () {
      return E.excelSafe(" =CMD()") === "' =CMD()" && E.excelSafe("\t=1+1") === "'\t=1+1";
    }
  },
  {
    id: "INV-05",
    category: "invariants",
    desc: "ulkeCoz blocks prototype-chain keys",
    run: function () {
      return E.ulkeCoz("__proto__") === null && E.ulkeCoz("constructor") === null;
    }
  },
  {
    id: "INV-06",
    category: "invariants",
    desc: "buildAuditMarkdown never leaks raw TIN or customer name",
    run: function () {
      var rec = {
        fullName: "Gizli Musteri",
        musteriTipi: "G",
        vatandaslik: "TR",
        dogumUlkesi: "US",
        ikamet: "TR",
        posta: "TR",
        slots: [{ ulke: "TR", tin: "10000000147" }],
        ozbeyanTarihi: "2026-06-01"
      };
      var ev = E.evaluate(rec, { today: TODAY });
      var md = E.buildAuditMarkdown(rec, ev);
      return md.indexOf("10000000147") === -1 && md.indexOf("Gizli Musteri") === -1;
    }
  }
];

function main() {
  var results = CASES.map(function (c) {
    var ok = false;
    var err = null;
    try {
      ok = Boolean(c.run());
    } catch (e) {
      err = e && e.message ? e.message : String(e);
    }
    return { id: c.id, category: c.category, desc: c.desc, passed: ok, error: err };
  });

  var passed = results.filter(function (r) { return r.passed; }).length;
  var total = results.length;
  var failedIds = results.filter(function (r) { return !r.passed; }).map(function (r) { return r.id; });
  var scorePct = Math.round((passed / total) * 1000) / 10;

  var reg = cp.spawnSync(process.execPath, [path.join(__dirname, "..", "test", "run.js")], {
    encoding: "utf8"
  });
  var regOk = reg.status === 0;

  var report = {
    generated_at_utc: new Date().toISOString(),
    score_pct: scorePct,
    passed: passed,
    total: total,
    regression_gate_passed: regOk,
    failed_ids: failedIds,
    cases: results
  };

  var outPath = path.join(__dirname, "evo_benchmark_report.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");

  console.log(JSON.stringify({
    score_pct: scorePct,
    passed: passed,
    total: total,
    regression_gate_passed: regOk,
    failed_ids: failedIds,
    report: outPath
  }, null, 2));

  if (!regOk) process.exitCode = 1;
}

main();
