require("./issue24_boundary.test.js")(test);

if (failed) {
  console.error(failed + " test başarısız");
  process.exit(1);
}
console.log("tüm testler geçti");
