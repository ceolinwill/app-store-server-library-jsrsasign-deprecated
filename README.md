# @apple/app-store-server-library 3.1.0: deprecated jsrsasign and unchecked OCSP freshness

`@apple/app-store-server-library@3.1.0`, the latest release, depends at runtime on `jsrsasign`, which its author marked as no longer maintained. `SignedDataVerifier` uses it to read certificate extensions and to build and parse OCSP requests and responses. This repository shows two things on the latest release:

1. Installing the library prints jsrsasign's deprecation warning.
2. Against Apple's live OCSP responder, the `thisUpdate` and `nextUpdate` that jsrsasign returns parse as `Invalid Date`, so `checkOCSPStatus` never checks a response's freshness ([#447](https://github.com/apple/app-store-server-library-node/issues/447), fixed on `main` by [#473](https://github.com/apple/app-store-server-library-node/pull/473) but not released).

## Reproduction

```sh
npm install
npm run check
```

Output (2026-12-05, Node 24, macOS):

```text
npm warn deprecated jsrsasign@11.1.5: This package is no longer maintained.
@apple/app-store-server-library 3.1.0 resolves jsrsasign 11.1.5
OCSP date "20261205142844Z" -> Invalid Date (getTime: NaN)
OCSP date "20261206022843Z" -> Invalid Date (getTime: NaN)
checkOCSPStatus accepted the response without checking its freshness
```

`check.cjs` asks Apple's OCSP responder (`http://ocsp.apple.com/ocsp03-applerootcag3`) about Apple's public WWDR G6 intermediate, using the same `checkOCSPStatus` that `SignedDataVerifier` runs for every chain when `enableOnlineChecks` is `true`. It wraps the private `parseX509Date` only to print what it returns. The certificates in `certs/` are Apple's public ones from https://www.apple.com/certificateauthority/.

## Expected

- The library's runtime dependencies are maintained.
- `checkOCSPStatus` rejects a `good` response whose `nextUpdate` has passed, so an old response replayed on the plain-HTTP OCSP request can't stand in for a current one.

## Actual

- `jsrsasign@11.1.5` is deprecated ("This package is no longer maintained.") and `main` still imports `KJUR`, `X509` and `ASN1HEX` from it in `jws_verification.ts`.
- In 3.1.0, `KJUR.asn1.ocsp.OCSPParser` returns GeneralizedTime with its trailing `Z` (`20261205142844Z`). `parseX509Date` only matches 14 digits with no suffix, so `new Date("20261205142844Z")` is `Invalid Date`, and both freshness comparisons in `checkOCSPStatus` (`dist/jws_verification.js`, lines 379–383) are `false` for `NaN`.

## Environment

- `@apple/app-store-server-library` 3.1.0, `jsrsasign` 11.1.5
- Node.js 24, macOS 27

## Upstream issue

https://github.com/apple/app-store-server-library-node/issues/485
