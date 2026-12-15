import { cpSync, copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(dirname(fileURLToPath(import.meta.url)));
const out = join(root, 'dist');
const read = name => readFileSync(join(root, name), 'utf8');
const write = (name, html) => writeFileSync(join(out, name), html);
const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);

function render(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error('Unknown template field: ' + key);
    return values[key];
  });
}

const layout = read('layout.html');
const detail = read('product.html');
const card = read('product-card.html');
const products = JSON.parse(read('products.json'));
const money = new Intl.NumberFormat('ko-KR');
const categories = Object.entries({all:'전체 상품', hair:'헤어', skin:'스킨', makeup:'메이크업'});

function navigation(home, prefix) {
  const links = categories.map(([key, label]) => {
    if (home) return `<button data-nav="${key}">${label}</button>`;
    const filter = key === 'all' ? '' : '?category=' + key;
    return `<a href="${prefix}${filter}#shop">${label}</a>`;
  });
  return `<nav class="nav" aria-label="상품 카테고리">${links.join('')}</nav>`;
}

function page({title, description, content, product, home = false}) {
  const prefix = product ? '../' : './';
  const files = ['products-data.js', 'shop.js'];
  if (home) files.push('routine-demo.js');
  return render(layout, {
    title: escape(title),
    metadata: description
      ? `<meta name="description" content="${escape(description)}">`
      : '<meta name="robots" content="noindex">',
    root: prefix,
    homeLink: home ? '#top' : prefix,
    scripts: files.map(name => `<script defer src="${prefix}${name}"></script>`).join('\n'),
    bodyAttributes: product ? ` data-product="${escape(product.id)}"` : '',
    navigation: navigation(home, prefix),
    content
  });
}

const byId = new Map(products.map(product => [product.id, product]));
const items = products.map((product, index) => {
  if (!/^[A-Z][0-9]+$/.test(product.id)) throw new Error('Invalid product ID: ' + product.id);
  const related = byId.get(product.relatedId);
  if (!related) throw new Error('Unknown related product: ' + product.relatedId);
  const values = Object.fromEntries(
    Object.entries(product).filter(([key]) => key !== 'steps').map(([key, value]) => [key, escape(value)])
  );
  return { ...values, index, slug: product.id.toLowerCase(),
    priceText: money.format(product.price) + '원',
    relatedName: escape(related.name), relatedSlug: related.id.toLowerCase(),
    steps: product.steps.map(step => '      <li>' + escape(step) + '</li>').join('\n') };
});

// Only clear the generated directory inside this project.
if (existsSync(out)) {
  if (!lstatSync(out).isDirectory() || realpathSync(out) !== out) throw new Error('Unexpected dist directory');
  rmSync(out, { recursive:true });
}
mkdirSync(join(out, 'products'), {recursive:true});
cpSync(join(root, 'assets'), join(out, 'assets'), {recursive:true});
const staticFiles = ['shop.css', 'shop.js', 'routine-demo.js', 'sitemap.xml'];
// Search Console HTML verification files belong beside sitemap.xml.
for (const entry of readdirSync(root, {withFileTypes:true})) {
  if (entry.isFile() && /^google[a-z0-9]+\.html$/i.test(entry.name)) staticFiles.push(entry.name);
}
for (const name of staticFiles) copyFileSync(join(root, name), join(out, name));

write('products-data.js', 'const products = ' + JSON.stringify(products, null, 2) + ';\n');
const cards = items.map(values => render(card, values).trimEnd()).join('\n');
write('index.html', page({
  title:'AIMtoLUV 에임투럽 | 나를 돌보는 감각',
  description:'AIMtoLUV 에임투럽 교육용 뷰티 스토어. 헤어, 스킨, 메이크업을 둘러보고 모의 구매를 체험하세요.',
  home:true,
  content:render(read('index.html'), {cards})
}));
for (const [index, product] of products.entries()) {
  const values = items[index];
  const content = render(detail, values);
  write('products/' + values.slug + '.html', page({
    product, title: product.name + ' | AIMtoLUV 에임투럽',
    description: product.tagline + ' ' + product.description + ' AIMtoLUV 교육용 모의 상품입니다.',
    content
  }));
}
write('404.html', page({title:'페이지를 찾을 수 없어요 | AIMtoLUV 에임투럽', content:read('404.html')}));
console.log('Built home and ' + products.length + ' product pages in dist.');
