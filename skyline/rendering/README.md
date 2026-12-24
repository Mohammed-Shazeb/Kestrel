# Kestrel rendering upgrade

This patch applies to the Rivals WebGL and Three.js bundles. The production packer expects the existing Rivals Cloudflare build. Run the scripts from the rendering directory, with that build under the sibling skyline/cloud directory relative to the rendering workspace. The packer stages fresh, content-hashed client scripts and keeps the existing multiplayer and analytics entry points.

Run bake.py in Blender background mode to generate env.txt from its bundled CC0 world maps. Run node production.cjs to stage the production assets.

Ultra sorts city batches front to back, culls hidden box faces and caps the render target at 1,679,616 pixels. The shared depth buffer supports the temporal resolve, camera motion blur and contact shadows.
