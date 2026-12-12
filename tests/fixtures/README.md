# Browser upload fixture

avatar.png is a synthetic 1 × 1 raster PNG used only for local upload/decode/persistence acceptance checks. It contains no personal image. Validation tests also inject the same tiny PNG data URL without browser filesystem access. The bundled trusted public/images/butler.svg is used to verify that untrusted SVG uploads are rejected by the picker.
