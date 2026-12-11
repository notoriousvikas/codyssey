# Asset and component acquisition
No actual 3D assets were supplied to this starter kit. All sources below are candidates, not approved downloads. Existing project models take priority. Verify exact item license and redistribution rights before copying into git, even for private repositories.

| Source | Candidate use | Rule |
|---|---|---|
| https://kenney.nl/assets | nature, paths, props | inspect exact pack license |
| https://quaternius.com/ | characters, rigs, vegetation | terms vary by pack; check redistribution |
| https://poly.pizza/ | Japanese props, individual GLB models | check per-model license and attribution |
| https://kaylousberg.com/game-assets | cohesive stylized packs | inspect pack terms |
| https://polyhaven.com/ | HDRI and textures | confirm license, use lightweight textures |
| https://www.blender.org/ | original temple, dojo, gate, workshop | author models to match actual asset style |
| https://www.mixamo.com/ | optional humanoid animations | verify usage/redistribution terms before committing |

## Components and official references
- https://threejs.org/docs/ — scene, materials, lights, geometry and loaders.
- https://r3f.docs.pmnd.rs/ — scene composition, performance and compatibility.
- https://drei.docs.pmnd.rs/ — GLTF loading, camera controls and helpers.
- https://github.com/pmndrs/react-three-rapier — optional collision/physics.
- https://github.com/pmndrs/gltfjsx — convert verified glTF models into reusable React components.
- https://zustand.docs.pmnd.rs/ — transient game state.
- https://microsoft.github.io/monaco-editor/ — editor; provide mobile fallback.
- https://www.radix-ui.com/primitives — accessible dialogs/tooltips when needed; customize visuals.
- https://lucide.dev/ — consistent HUD icons.
- https://fastapi.tiangolo.com/ — API; https://docs.pytest.org/ — tests.
- https://code.claude.com/docs/en/skills — Claude Code skill authoring.
Use official examples as references; copy snippets only when terms permit. Do not import UI kits wholesale; no generic dashboard aesthetic. Verify dependency versions and licenses before installation.

## Asset workflow
1. Inventory actual supplied files; record author, source URL, exact license, evidence, hash, dimensions, mesh/material counts, texture sizes, rig and clips. Mark unknowns blocked.
2. Choose one coherent visual family. Map existing assets to landmarks; list missing models, build original or license compatible replacements. Avoid mixing realism with stylized low-poly.
3. Normalize scale, Y-up orientation, pivot at ground, materials and texture color space. Export GLB with measured bounds and verify animation clips. Make simplified colliders separate from render meshes.
4. Keep originals only when redistribution allows; store optimized runtime files in public/assets by category. Use instancing for repeated props; compress textures/meshes only when tested. Add attribution when required. No hotlinked remote runtime models by default.
5. Update ASSET_REGISTER.csv and credits before commit. If license forbids raw redistribution, exclude source files and document authorized local acquisition. Do not treat missing licenses as permission.

## Initial model needs (unverified)
Torii, temple/pagoda, workshop, dojo, arena, humanoid + idle/walk, Sakura tree, rocks, lantern, bridge, stone path, river surface, mountain silhouettes, crystal, banner, bench, signs. Use labelled greyboxes until real models are approved. Do not invent local asset filenames.
