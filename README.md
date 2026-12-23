# complaint-helper

Flarum extension: complaint helper page at `/complaint`. Residents pick a
category, fill building/unit, date and a short description; the page builds
a ready-to-paste complaint text for the local government service channels
(mini-program / app / 12345 hotline) with one-tap copy. After submitting,
logged-in users can record their ticket number; only aggregate counts by
category are shown publicly. No room numbers or phone numbers are stored.

Site settings (database): `leungking-complaint-helper.estate`,
`leungking-complaint-helper.address`.

Upgrade: back up, `composer update flarum/core -W`, migrate, cache:clear,
check /complaint renders and copy works.
