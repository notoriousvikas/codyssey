# Runtime assets

Add approved runtime files under `public/assets/` in `buildings/`, `characters/`, `vegetation/`, `environment/`, `textures/` or `animations/`.

- Match each file to [the asset register](../../docs/ASSET_REGISTER.csv) and record the exact source, author, license evidence, redistribution terms, required credits, SHA-256 and measured file details. Preserve required license notices and third-party attribution with the runtime distribution.
- Export GLB by default. A glTF package must keep its approved, audited local dependencies alongside it. Keep binary assets and textures local and avoid absolute external URIs.
- Normalize to Y-up, +Z forward, ground-centred pivot and approximately one metre per unit. Verify measured bounds, textures, material channels, rig and exact clip names. Use separate collision geometry.
- In the manifest, keep assets pending until approved. Mark approved entries ready with a standard variant. Use optional low and high variants with the same bounds, rig and orientation. The loader falls back to the standard variant when a quality-specific variant is absent.
- The foundation loader supports core glTF without extra geometry or texture decoders. Add a compression decoder only when a selected asset requires it and its loading cost can be tested.
