# Shelf notes fixture

Hand-written notes for the Shelf fixture in `../shelf/`, as an agent would leave them, for the `update` test. The test copies them into a temporary notes folder and runs `update` on Shelf.

- `_project.yml` has a summary, so the project is not missing.
- `src/search/search.ts.yml` has a comment, a note on `rankBy` whose `reviewed.facts` hash is wrong (stale, `facts changed`), a note on `removedHelper`, which the code does not have (orphan, `node removed`), and a note on `toWords`. `update` adds stubs for the other search nodes around them without changing these lines.
- `src/search/old-search.ts.yml` is the notes file of a source file that does not exist (orphan, `source file deleted`).
- `_folders/src/legacy.yml` is the note of a folder that does not exist (orphan, `node removed`).
