const fs = require('node:fs');
const {createElement: h} = require('react');
const {renderToStaticMarkup: render} = require('react-dom/server');
const {Button} = require('@astryxdesign/core/Button');
const {Icon} = require('@astryxdesign/core/Icon');
const {Images} = require('lucide-react');

function packageCss(name) {
  return fs.readFileSync(require.resolve(name), 'utf8');
}

// 독립 HTML과 데스크톱 화면 양쪽에 사용한 디자인 자산의 고지를 함께 보관한다.
function designNotices() {
  const readLicense = name => fs.readFileSync(require('node:path').join(require('node:path').dirname(require.resolve(name + '/package.json')), 'LICENSE'), 'utf8');
  const mit = readLicense('react');
  return 'Astryx Core and Butter theme (MIT)\n'+mit+'\nLucide Icons\n'+readLicense('lucide-react');
}

function designPage(page) {
  // 기존 이벤트와 다국어 처리에 쓰는 id·속성은 실제 버튼에 그대로 둔다.
  const primary = new Set(['btn-open-files', 'btn-empty-open']);
  page = page.replace(/<button ([^>]*\bid="(?:btn-open-files|btn-empty-open|btn-empty-sample|viewer-edit|free-(?:view|filter|bubble|favorites)-menu|btn-action-(?:save|rename)|btn-open-(?:settings|print)|free-help-button)"[^>]*)>([^<]*)<\/button>/g, (_, attributes, label) => {
    const props = Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(match => [match[1], match[2]]));
    delete props.class;
    return render(h(Button,{...props, size:'sm', variant:primary.has(props.id)?'primary':'secondary', label:label.trim()}));
  });
  const mark = icon => render(h(Icon, {icon, size:'lg', color:'inherit'}));
  const symbol = fs.readFileSync(require('node:path').join(__dirname,'ongi-symbol.svg'),'utf8').replace('<svg ', '<svg aria-hidden="true" ');
  page = page.replace('<strong class="viewer-brand">','<strong class="viewer-brand">'+symbol);
  page = page.replace(/(<div id="empty-dropzone"[^>]*>\s*)<div[^>]*>\s*🖼️\s*<\/div>/, '$1<figure class="photo-mark" aria-hidden="true">'+mark(Images)+'</figure>');
  return page.replace('</head>', '<link rel="icon" href="data:image/x-icon;base64,'+fs.readFileSync(require('node:path').join(__dirname,'ongi-icon.ico')).toString('base64')+'"><script type="text/plain" id="astryx-notices">'+designNotices()+'</script></head>').replace('<html ', '<html data-astryx-theme="butter" ').replace(/<title>ONGI Image Viewer<\/title>/,'<title>ONGI Image Viewer</title>');
}

module.exports = {
  designPage,
  foundation: ['@astryxdesign/core/reset.css','@astryxdesign/core/astryx.css','@astryxdesign/theme-butter/theme.css'].map(packageCss).join('\n')
};