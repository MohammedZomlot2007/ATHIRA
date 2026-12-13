export function softwareGL(gl: WebGL2RenderingContext) {
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  return Boolean(
    debug &&
    /swiftshader|llvmpipe|software|basic render/i.test(
      gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
    ),
  );
}
