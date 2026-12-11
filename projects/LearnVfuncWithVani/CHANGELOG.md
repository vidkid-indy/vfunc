# Changelog — Learn vfunc with Vani

This sample has its own version (not published to npm). It runs against the `dist/` files of the repository. / 이 샘플은 자체 버전을 가지며 npm에 게시하지 않습니다. 저장소의 `dist/` 파일로 실행합니다.

## [Unreleased]

### Added
- Full lessons for the rest of the first-timer path, so all of its 16 nodes now have code (the changed lines marked) and a question, in Korean and English: HTML area to vfunc, state, events, safe HTML, two vfuncs, shared module, lists, methods and refs, lifecycle, the two AI rule files, asking for a screen, and the boss (with a link to the tutorial). Judge AI code gained code and a question.
- Tests that run the code of every runnable lesson with the repository's vfunc, in both languages.

## [0.1.0] - 2026-12-11

The first version, a member of the vani family (D-064). Uses vfunc 1.4.0 (layer 1 and vfunc-ui).

### Added
- A skill tree for learning vfunc, one concept per node: 83 nodes in three layers (vfunc core 38, vfunc ui 22, vfunc class 23), six branches per layer and a boss per layer. Each node card has see, touch, ask (an AI request to copy, with what to check in the result) and judge (one question), "mark as done" and "ask an AI tutor".
- Fully written nodes: Plain HTML, Reuse a vfunc (two greeters drawn live by the page's vfunc), A vfunc controls vfuncs, Judge AI code, Spot the bugs (pick the wrong lines, then check).
- Paths (first-timer, publisher, SPA, business apps, fast with AI) with the time left; vani with a flag beside the next recommended node; the layer's vfunc mark when its boss is done.
- Korean and English, light and dark, phones (the card opens as a bottom sheet), a hash address per node (`#/n/l1-reuse`). Progress stays in the browser (`localStorage`).
- The mascot edition "vani guide" with the learning book (`design/vani-guide-spec.md`).
- Version wording with no number written by hand: requests say "vfunc <running version> or later (<major>.x)" from `vf.version`, vfunc-class "<line>.x (<version> or later)" from `layer3/dist/vfunc-class.meta.json`, and nodes newer than 1.0.0 say since when (`since`).

### Changed (from the draft "Vani Skill Tree" made outside the repository)
- The name is now Learn vfunc with Vani / 바니랑 vfunc 배우기, with the book icon. The saved progress and language of the draft (`vani-skilltree.*` keys) are read once, so nothing is lost.
- vfunc comes from the repository's `dist/` instead of a copied `vendor/` folder.
