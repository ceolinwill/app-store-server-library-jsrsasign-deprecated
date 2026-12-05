const fs = require("node:fs");
const path = require("node:path");
const { X509Certificate } = require("node:crypto");
const { SignedDataVerifier, Environment } = require("@apple/app-store-server-library");

const jsrsasign = require("jsrsasign/package.json");
const library = require("@apple/app-store-server-library/package.json");
console.log(`@apple/app-store-server-library ${library.version} resolves jsrsasign ${jsrsasign.version}`);

// Apple's public certificates from https://www.apple.com/certificateauthority/
const root = fs.readFileSync(path.join(__dirname, "certs/AppleRootCA-G3.cer"));
const intermediate = new X509Certificate(fs.readFileSync(path.join(__dirname, "certs/AppleWWDRCAG6.cer")));

const verifier = new SignedDataVerifier([root], true, Environment.SANDBOX, "com.example");
const parse = verifier.parseX509Date.bind(verifier);
verifier.parseX509Date = (value) => {
  const date = parse(value);
  console.log(`OCSP date ${JSON.stringify(value)} -> ${String(date)} (getTime: ${date.getTime()})`);
  return date;
};

// Asks Apple's live OCSP responder about the WWDR G6 intermediate, the same check
// SignedDataVerifier runs for every chain when enableOnlineChecks is true.
verifier
  .checkOCSPStatus(intermediate, new X509Certificate(root))
  .then(() => console.log("checkOCSPStatus accepted the response without checking its freshness"))
  .catch((error) => {
    console.log("checkOCSPStatus rejected the response:", error);
    process.exitCode = 1;
  });
