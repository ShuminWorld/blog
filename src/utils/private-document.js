const ALLOWED_TAGS = new Set(
  'html head body title style main header footer nav section article aside div span p h1 h2 h3 h4 h5 h6 b strong i em small code pre br hr ul ol li table thead tbody tfoot tr th td caption colgroup col a img button input select option label details summary blockquote'.split(
    ' '
  )
);
const ALLOWED_ATTRIBUTES = new Set(
  'id class title style role colspan rowspan scope value selected placeholder name for alt width height open'.split(
    ' '
  )
);

// Parse in an inert document; never insert uploaded HTML into the admin DOM.
export function buildPrivateDocument(html, token) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  const nonce = crypto.randomUUID().replaceAll('-', '');
  for (const element of [...doc.querySelectorAll('*')]) {
    const tag = element.localName;
    if (!ALLOWED_TAGS.has(tag)) {
      element.remove();
      continue;
    }
    const href = tag === 'a' ? (element.getAttribute('href')?.trim() ?? '') : '';
    for (const attr of [...element.attributes]) {
      if (
        !ALLOWED_ATTRIBUTES.has(attr.name) &&
        !attr.name.startsWith('data-') &&
        !attr.name.startsWith('aria-')
      ) {
        element.removeAttribute(attr.name);
      }
    }
    if (tag === 'a') {
      if (href.startsWith('#')) element.setAttribute('href', href);
      else if (/^https?:\/\//i.test(href)) {
        element.setAttribute('href', href);
        element.setAttribute('target', '_blank');
        element.setAttribute('rel', 'noopener noreferrer');
      }
    }
  }
  for (const input of doc.querySelectorAll('input')) input.setAttribute('type', 'search');
  for (const button of doc.querySelectorAll('button')) button.setAttribute('type', 'button');
  const csp = doc.createElement('meta');
  csp.httpEquiv = 'Content-Security-Policy';
  csp.content = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; font-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`;
  doc.head.prepend(csp);
  const viewport = doc.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width, initial-scale=1';
  doc.head.append(viewport);
  const script = doc.createElement('script');
  script.setAttribute('data-private-runtime', 'true');
  script.textContent = `
const token = ${JSON.stringify(token)};
const cards = [...document.querySelectorAll('.card')];
const query = document.querySelector('#query');
const category = document.querySelector('#category');
const priority = document.querySelector('#priority');
function resize() {
 const root = document.querySelector('main') || document.body;
 parent.postMessage({type:'private-document-size', token, height:Math.ceil(root.getBoundingClientRect().height + 32)}, '*');
}
function filter() {
 let count=0;
 for(const card of cards) {
  const match=card.textContent.toLowerCase().includes((query?.value||'').toLowerCase()) && (!category?.value || (card.dataset.category||'').includes(category.value)) && (!priority?.value || card.dataset.priority===priority.value);
  card.hidden=!match; if(match)count++;
 }
 const counter=document.querySelector('#count');
 if(counter)counter.textContent=count+' / '+cards.length+'편';
 requestAnimationFrame(resize);
}
for(const control of [query,category,priority]) control?.addEventListener('input',filter);
document.querySelector('#reset')?.addEventListener('click',()=>{for(const c of [query,category,priority])if(c)c.value='';filter();});
window.addEventListener('hashchange',()=>{const target=document.getElementById(location.hash.slice(1));if(target?.classList.contains('card')&&target.hidden){for(const c of [query,category,priority])if(c)c.value='';filter();target.scrollIntoView();}});
new ResizeObserver(resize).observe(document.querySelector('main')||document.body);
filter();
`;
  doc.body.append(script);
  return (
    '<!doctype html>\n' +
    doc.documentElement.outerHTML.replace(
      '<script data-private-runtime="true">',
      `<script nonce="${nonce}">`
    )
  );
}

export function mountPrivateDocument(container, html, title) {
  const frame = document.createElement('iframe');
  const token = crypto.randomUUID();
  frame.title = title || '비공개 문서';
  frame.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
  frame.referrerPolicy = 'no-referrer';
  frame.style.cssText =
    'display:block;width:100%;height:800px;border:0;background:#f5f5ef;border-radius:12px;';
  const onMessage = (event) => {
    if (
      event.source !== frame.contentWindow ||
      event.data?.token !== token ||
      event.data?.type !== 'private-document-size'
    )
      return;
    const height = event.data.height;
    if (typeof height === 'number' && Number.isFinite(height))
      frame.style.height = `${Math.max(400, Math.min(100000, height))}px`;
  };
  window.addEventListener('message', onMessage);
  frame.srcdoc = buildPrivateDocument(html, token);
  container.replaceChildren(frame);
  return () => {
    window.removeEventListener('message', onMessage);
    frame.remove();
  };
}
