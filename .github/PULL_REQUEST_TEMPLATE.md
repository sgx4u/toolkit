## What changed

<!-- One short paragraph. Include why this changed. -->

## Checklist

- [ ] A changeset is added when a caller of a released library can notice the change (`pnpm changeset`). A library before its first release gets none
- [ ] Tests cover the behavior
- [ ] README updated when the public API changed
- [ ] `docs/` updated when a chapter or a module page would now mislead its reader, with nothing secret or private in it
- [ ] Targets `develop` for stable work, or `beta` for an experiment. A breaking change uses the `Breaking` category and a migration snippet. A patch or minor fix for an older major targets `release/**`
- [ ] Package names and imports use the public `@sgx4u` scope

## Breaking changes

<!-- None, or the migration steps. -->
