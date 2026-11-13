# vendor/

Third-party code that SimpleFrontend01 uses, copied here unchanged so that the sample runs without a network (and without a CDN that could change under it). The page loads these files from its own site (the CSP allows no other host). / SimpleFrontend01이 쓰는 서드파티 코드를 고치지 않고 복사해 둔 폴더입니다. 네트워크 없이도 실행되고, CDN이 바뀔 걱정이 없습니다. 페이지는 이 파일들을 자기 사이트에서 불러오며 CSP는 다른 호스트를 허용하지 않습니다.

| Folder | What it is | Version | License | Taken from | Used by |
|---|---|---|---|---|---|
| `sql.js/` | SQLite compiled to WebAssembly | 1.13.0 | MIT | `https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/` (`sql-wasm.js`, `sql-wasm.wasm`) | the mock database (`js/mock/db.js`) |
| `suneditor/` | HTML editor | 2.47.5 | MIT | `https://cdn.jsdelivr.net/npm/suneditor@2.47.5/dist/` (`suneditor.min.js`, `css/suneditor.min.css`) | the posts (`VEditorSun`) |
| `xlsx/` | SheetJS, Excel files | 0.19.3 | Apache-2.0 | `https://cdn.sheetjs.com/xlsx-0.19.3/package/dist/xlsx.full.min.js` | Excel export and import (`VExcelSheetjs`) |

SHA-384 of the files (the same as the SRI values that the sample used when it loaded them from a CDN) / 파일의 SHA-384:

```text
sql.js/sql-wasm.js            sha384-DJiKBv+LC78e5InEB+MvFIAH079ynMK/ERTtFUCpDzXhH1Bht7aVfpg3yOVsuYl9
suneditor/suneditor.min.js    sha384-moixAGEHEWdvXIowpOLJrUUMjrmxhi3fEHysEa1d1anbTW2+S8bXJLmbkOaGUmQe
suneditor/suneditor.min.css   sha384-cKg2JXx5+ObXWYAz8PX/hvQmOeD/b8sk57yvjxE86AJfcqKENJg2ZR6ggmXqn1o6
xlsx/xlsx.full.min.js         sha384-QOLV4jDrHYFU/0mHkVIR8QkZgRISiTcaqHqMGcW7LZ5/DGKTJWGwVFCh5knANMvj
```

Each folder keeps the license text of the library (`LICENSE`); the list of all third-party code is `third-party.json` at the root of the repository. / 폴더마다 라이브러리의 라이선스 본문(`LICENSE`)이 있고, 전체 목록은 저장소 루트의 `third-party.json`입니다.

SheetJS 0.19.3 is not on npm (the npm package stops at 0.18.5, which has a known weakness with files made to harm): it comes from the SheetJS CDN. To update a library, replace its folder, then the hash above, the SRI in `js/common/excel.js` (SheetJS), `third-party.json` and the version in `index.html`'s comment. / SheetJS 0.19.3은 npm에 없고(npm은 약점이 있는 0.18.5까지) SheetJS 자체 CDN에서 받았습니다. 라이브러리를 바꿀 때는 폴더, 위의 해시, `js/common/excel.js`의 SRI(SheetJS), `third-party.json`을 함께 고칩니다.
