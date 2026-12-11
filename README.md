# Stekky

**Stekky** is a calm, privacy-first social app where your Home is your own personal space: you fill it with widgets
and games, chat with friends and play together. No algorithmic feed, no engagement pressure.

Try it: **[stekky.online](https://stekky.online/login.html)** (open beta, Dutch and English).

> This repository is still called **Fibro**, the original name of the project. Internal names (`fibro_` keys,
> FibroDB) keep that name on purpose.

---

## Why Stekky?

Stekky is inspired by early social networks, when a profile felt like a personal website rather than a performance
stage. Today most apps revolve around feeds chosen by an algorithm, likes and endless scrolling.

Stekky aims for the opposite:
- **Home-first**: your own space is the center, not a global feed
- **Small, trusted networks**: you only become friends through an invitation, nobody can look you up
- **Privacy-first**: chats are end-to-end encrypted and your content is yours
- **Customization as expression**: few limits, many possibilities

---

## What is in it now?

- **Your Home**: arrange widgets (weather, clock, music player, mood and more) and choose your own style and skins
- **Chat**: end-to-end encrypted, with stickers and game invitations
- **Play together**: card games, board games and arcade games, against the computer, with a friend or in a group
  chat, with webcam and audio while you play
- **Geomon**: an outdoor walking game where you meet, catch and care for geomon, with a game-world radar, chests and
  battles
- **Stekky Store**: install the widgets, games and skins you want
- **Casino games** (poker, blackjack, video poker, fruit machine) use play money only: tokens can never be bought or
  cashed out
- **Demos**: every single-player game can be tried for 2 minutes without an account on
  [stekky.online](https://stekky.online/login.html)

Stekky runs in the browser as an installable web app (PWA). An Android app (APK) is built from the same code.

---

## Project status

Stekky is in **open beta**. Registration is open; things can still change or break.

Stekky is made by Marcel, who is not a programmer: it is built with the help of AI coding assistants (Claude and
Codex), with automated Node and browser tests on every pull request. Honest feedback, also on the code, is very
welcome.

---

## Contributing

Stekky is open source and welcomes contributors. The plan is to fill the Store together with the community.

You can help by:
- Testing the beta and reporting bugs
- Ideas for widgets, games and skins for the Store
- UI/UX and accessibility
- Reviewing privacy and security
- Translations and documentation

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for details. Security issues: see [`SECURITY.md`](SECURITY.md).

---

## License

GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later), see [`LICENSE`](LICENSE)
and the explanation in [`LICENTIE.md`](LICENTIE.md). The name "Stekky", the app icon and the logo are not covered
by this license. Versions published before 13 November 2026 were under the MIT License.

Third-party parts keep their own licenses: fonts in `lettertypen/` (OFL-1.1 / Apache-2.0), `vendor/jsqr`
(Apache-2.0), `vendor/stockfish` (GPL-3.0), and the three-player chess artwork, adapted board geometry, and reference
fixture (CC BY-SA 3.0, see [artwork attribution](assets/chess-three/README.md)).

For three-player chess setup, FIBRO TEST, and validation commands, see the
[integration handoff](docs/three-player-integration.md).
