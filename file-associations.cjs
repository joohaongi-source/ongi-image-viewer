const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync, rmdirSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

const mimeTypes = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg',
  '.png': 'image/png', '.gif': 'image/gif', '.bmp': 'image/bmp',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
};
const applicationName = 'ONGI Image Viewer';
const progId = 'ONGI.ImageViewer.Image';
const namedApplications = 'Software\\RegisteredApplications';
const capabilities = 'Software\\ONGI\\ImageViewer\\Capabilities';
const classes = 'Software\\Classes';
const applicationKey = `${classes}\\Applications\\${applicationName}.exe`;
const progIdKey = `${classes}\\${progId}`;
const defaultAppsUrl = `ms-settings:defaultapps?registeredAppUser=${encodeURIComponent(applicationName)}`;

function registryDocument(launcher, uninstall = false) {
  const document = ['Windows Registry Editor Version 5.00'];
  const quote = (value) => JSON.stringify(value);
  const entry = (name, value) => `${quote(name)}=${quote(value)}`;
  const key = (name, ...values) => document.push('', `[HKEY_CURRENT_USER\\${name}]`, ...values);
  const extensions = Object.keys(mimeTypes);

  if (uninstall) {
    for (const name of [progIdKey, applicationKey, capabilities]) {
      document.push('', `[-HKEY_CURRENT_USER\\${name}]`);
    }
    key(namedApplications, `${quote(applicationName)}=-`);
    for (const extension of extensions) {
      key(`${classes}\\${extension}\\OpenWithProgids`, `${quote(progId)}=-`);
    }
  } else {
    const command = quote(`"${launcher}" "%1"`);
    key(progIdKey, '@="ONGI 이미지"');
    key(`${progIdKey}\\DefaultIcon`, `@=${quote(`"${launcher}",0`)}`);
    key(`${progIdKey}\\shell\\open\\command`, `@=${command}`);
    key(applicationKey, entry('FriendlyAppName', applicationName));
    key(`${applicationKey}\\shell\\open\\command`, `@=${command}`);
    key(`${applicationKey}\\SupportedTypes`, ...extensions.map((extension) => entry(extension, '')));
    key(capabilities, entry('ApplicationName', applicationName),
      entry('ApplicationDescription', 'ONGI 사진 및 이미지 뷰어'));
    key(`${capabilities}\\FileAssociations`, ...extensions.map((extension) => entry(extension, progId)));
    key(namedApplications, entry(applicationName, capabilities));
    for (const extension of extensions) {
      key(`${classes}\\${extension}\\OpenWithProgids`, `${quote(progId)}=hex(0):`);
    }
  }
  return document.join('\r\n') + '\r\n';
}

function updateFileAssociations(executable, uninstall) {
  const launcher = path.resolve(path.dirname(executable), '..', path.basename(executable));
  const directory = mkdtempSync(path.join(tmpdir(), 'ongi-associations-'));
  const file = path.join(directory, 'associations.reg');
  const reg = path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'reg.exe');
  try {
    writeFileSync(file, '\uFEFF' + registryDocument(launcher, uninstall), 'utf16le');
    execFileSync(reg, ['import', file], { windowsHide: true, timeout: 5000 });
  } finally {
    rmSync(file, { force: true });
    rmdirSync(directory);
  }
}

module.exports = { defaultAppsUrl, mimeTypes, registryDocument, updateFileAssociations };
