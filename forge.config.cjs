const path = require('node:path');
const product = require('./package.json');
const copyright = 'Copyright © 2026 ONGI';

module.exports = {
  outDir: process.env.ONGI_FORGE_OUT_DIR,
  packagerConfig: {
    asar: true,
    appCopyright: copyright,
    win32metadata: { CompanyName: product.author, ProductName: product.productName },
    extraResource: [path.join(__dirname, 'ONGI-LICENSE.txt')],
    ignore: /^\/(?:baseline|tests|out|_trash_pending|verify-viewer\.cjs|ONGI_Image_Viewer-Astryx\.html|astryx-design\.cjs|astryx-viewer\.css|astryx-themes\.js|AGENTS\.md|GEMINI\.md)(?:\/|$)/
  },
  makers: [{
    name: '@electron-forge/maker-squirrel',
    config: {
      name: 'ongi_image_viewer',
      title: product.productName,
      copyright,
      setupExe: 'ONGI-Image-Viewer-' + product.version + '.exe',
      additionalFiles: [{src:'LICENSES.chromium.html',target:'lib\\net45'}]
    }
  }]
};