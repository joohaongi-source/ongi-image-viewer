const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const asar=require('@electron/asar');
const {execFileSync}=require('node:child_process');
const {createWindowsInstaller}=require('electron-winstaller');
const config=require('./forge.config.cjs');
const product=require('./package.json');

async function make() {
  const work=fs.mkdtempSync(path.join(os.tmpdir(),'ongi-astryx-'));
  const staging=path.join(work,'app');
  fs.mkdirSync(staging);
  // 빌드 도구와 디자인 소스는 제외하고 앱이 실제로 읽는 파일만 담는다.
  const files=['app-pages','ongi-icon.ico','main.cjs','preload.cjs','file-associations.cjs','studio.html','tabs.js','shell.css','ONGI-LICENSE.txt'];
  for(const file of files) fs.cpSync(path.join(__dirname,file),path.join(staging,file),{recursive:true});
  const {devDependencies, scripts, config:unused, ...metadata}=product;
  fs.writeFileSync(path.join(staging,'package.json'),JSON.stringify(metadata,null,2));
  const lock=require('./package-lock.json');
  for(const [relative,entry] of Object.entries(lock.packages)) {
    if(!relative || entry.dev || entry.peer) continue;
    const dest=path.join(staging,relative);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.cpSync(path.join(__dirname,relative),dest,{recursive:true,filter:f=>path.basename(f)!=='node_modules'});
  }
  // 설치된 Electron 배포본을 사용해 동일한 Windows 런타임을 오프라인으로 묶는다.
  const dir=path.join(work,'packed');
  const runtime=path.dirname(require('electron'));
  fs.cpSync(runtime,dir,{recursive:true,filter:file=>path.basename(file)!=='default_app.asar'});
  const executable=path.join(dir,product.productName+'.exe');
  fs.renameSync(path.join(dir,'electron.exe'),executable);
  const editor=path.join(path.dirname(require.resolve('electron-winstaller/package.json')),'vendor','rcedit.exe');
  execFileSync(editor,[executable,'--set-icon',path.join(__dirname,'ongi-icon.ico'),'--set-version-string','ProductName',product.productName,'--set-version-string','FileDescription',product.productName,'--set-version-string','CompanyName',product.author,'--set-product-version',product.version,'--set-file-version',product.version],{windowsHide:true});
  await asar.createPackage(staging,path.join(dir,'resources','app.asar'));
  fs.copyFileSync(path.join(__dirname,'ONGI-LICENSE.txt'),path.join(dir,'resources','ONGI-LICENSE.txt'));
  const output=path.join(work,'installer');
  const maker=config.makers[0].config;
  await createWindowsInstaller({...maker,setupIcon:path.join(__dirname,'ongi-icon.ico'),appDirectory:dir,outputDirectory:output,authors:product.author,
    exe:product.productName+'.exe',noMsi:true});
  const destination=path.join(__dirname,'out','installers');
  fs.mkdirSync(destination,{recursive:true});
  fs.copyFileSync(path.join(output,maker.setupExe),path.join(destination,maker.setupExe));
  console.log('Packaged executable:',path.join(dir,product.productName+'.exe'));
  console.log('Installer:',path.join(destination,maker.setupExe));
}

make().catch(error=>{console.error(error);process.exitCode=1});
