# Music list

The `/music/` page is a public, static list of songs. Its metadata lives in `src/data/music.ts`; no account or database is required to edit the list.

Add an entry to `favoriteSongs` with a lowercase, URL-safe `slug`, `title`, `artist`, and `album`. Keep a song's slug stable because writing posts may link to `/music/#<slug>`.

The page does not host audio. The upstream repository contains MP3 files, but they are not copied into this site so visits do not download copyrighted audio or large files. Add a provider link only when there is a verified track URL to use.
