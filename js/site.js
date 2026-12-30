'use strict';

/* ---------- Images: fills in every data-image and data-thumb from js/images.js ---------- */

const root = document.documentElement;
const link = (url, text) => '<a href="' + url + '" target="_blank">' + text + '</a>';

function creditHtml(name) {
    const { credit, source } = IMAGES[name];
    return 'Credit: ' + link(source, credit.replace(/&/g, '&amp;'));
}

function imgHtml(name, sizes) {
    const { title, width, height, small = 900 } = IMAGES[name];
    return '<img src="images/' + name + '-small.webp" ' +
        'srcset="images/' + name + '-small.webp ' + small + 'w, images/' + name + '-large.webp ' + width + 'w" ' +
        'sizes="' + sizes + '" width="' + width + '" height="' + height + '" alt="' + title + '" loading="lazy">';
}

function zoomHtml(name, sizes) {
    return '<button type="button" class="frame zoom" data-name="' + name + '" aria-label="Enlarge image: ' +
        IMAGES[name].title + '">' + imgHtml(name, sizes) + '</button>';
}

/* Thumbnails are too small for a caption, so their credits are listed at the foot of the page. */
function thumbCreditsHtml(names) {
    return 'Thumbnails: ' + [...new Set(names)]
        .map(name => IMAGES[name].title + ' (' + IMAGES[name].telescope + '). ' + creditHtml(name)).join('. ') + '.';
}

document.querySelectorAll('figure[data-image]').forEach(figure => {
    const name = figure.dataset.image;
    if (!figure.querySelector('img')) {
        const sizes = figure.closest('.pair') ? '(max-width: 640px) 100vw, 500px' : '(max-width: 820px) 100vw, 800px';
        figure.insertAdjacentHTML('afterbegin', zoomHtml(name, sizes));
    }
    figure.querySelector('figcaption').insertAdjacentHTML('beforeend', ' <small>' + creditHtml(name) + '</small>');
});

document.querySelectorAll('.programs .thumb').forEach(thumb => {
    thumb.innerHTML = imgHtml(thumb.dataset.thumb, '140px');
    thumb.firstChild.alt = '';   // the program name beside it says it already
});
document.querySelector('#page-home [data-thumb-credits]').innerHTML =
    thumbCreditsHtml([...document.querySelectorAll('.programs .thumb')].map(thumb => thumb.dataset.thumb));

/* ---------- Transitions ---------- */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let running = null;

/*
 * Runs change() as an animated transition, or directly where that is unsupported or unwanted.
 * kind becomes a class on <html> meanwhile. If from is given, it grows into the element change() returns.
 */
function transition(kind, change, from) {
    if (!document.startViewTransition || reducedMotion.matches) {
        change();
        return;
    }
    let to;
    root.classList.remove('to-page', 'to-image', 'to-list');
    root.classList.add(kind);
    if (from) from.style.viewTransitionName = 'subject';

    const current = running = document.startViewTransition(async () => {
        to = change();
        if (from) from.style.viewTransitionName = '';
        if (from && to) {
            to.style.viewTransitionName = 'subject';
            await loaded(to.querySelector('img') || to);
        }
    });
    current.ready.catch(() => {});   // skipped because another transition started
    current.finished.finally(() => {
        if (to) to.style.viewTransitionName = '';
        if (running === current) root.classList.remove(kind);
    });
}

/* Wait for a picture so it does not pop in halfway, but never hold the page up for long. */
function loaded(img) {
    img.loading = 'eager';
    return Promise.race([img.decode().catch(() => {}), new Promise(done => setTimeout(done, 400))]);
}

/* ---------- Page switching: #research shows a page, #pearls a section inside one ---------- */

const pages = [...document.querySelectorAll('.page')];
let clickedThumb = null;

function showPage() {
    const name    = location.hash.slice(1);
    const section = document.getElementById(name);
    const current = document.getElementById('page-' + name) || section?.closest('.page') || pages[0];

    pages.forEach(page => { page.hidden = page !== current; });
    document.querySelectorAll('.site-header nav a').forEach(a => {
        if ('page-' + a.hash.slice(1) === current.id) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
    });
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);

    if (current.id === 'page-publications') loadPublications();
    return section?.querySelector('.zoom');
}

document.querySelector('.programs').addEventListener('click', event => {
    clickedThumb = event.target.closest('a')?.querySelector('.thumb');
});

window.addEventListener('hashchange', () => {
    if (lightbox.open) lightbox.close();
    transition('to-page', showPage, clickedThumb);
    clickedThumb = null;
    root.classList.add('visited');
});

/* ---------- Lightbox ---------- */

const lightbox    = document.getElementById('lightbox');
const lightboxImg = lightbox.querySelector('img');
let zoomed = null;

document.addEventListener('click', event => {
    const button = event.target.closest('.zoom');
    if (!button) return;
    zoomed = button;
    const name = button.dataset.name, image = IMAGES[name];

    transition('to-image', () => {
        lightboxImg.width  = image.width;
        lightboxImg.height = image.height;
        lightboxImg.alt    = image.title;
        lightboxImg.src    = button.querySelector('img').currentSrc || 'images/' + name + '-small.webp';
        lightbox.querySelector('p').innerHTML = image.title + ', ' + image.telescope + '. <small>' + creditHtml(name) + '</small>';
        lightbox.showModal();
        return lightboxImg;
    }, button);

    const large = new Image();
    large.src = 'images/' + name + '-large.webp';
    large.decode().then(() => { if (zoomed === button) lightboxImg.src = large.src; }).catch(() => {});
});

function closeLightbox() {
    const button = zoomed;
    zoomed = null;
    transition('to-image', () => { lightbox.close(); return button; }, lightboxImg);
}

lightbox.addEventListener('click', event => { if (!event.target.closest('a')) closeLightbox(); });
lightbox.addEventListener('cancel', event => { event.preventDefault(); closeLightbox(); });

/* ---------- Publications: built from the two JSON files in the repo root ---------- */

const ADS_URL    = 'https://ui.adsabs.harvard.edu/';
const ADS_SEARCH = ADS_URL + 'search/q=orcid%3A0000-0002-6150-833X&sort=date+desc';
const MAX_AUTHORS = 7;

const pubList   = document.getElementById('pub-list');
const pubStatus = document.getElementById('pub-status');

let adsPapers = [], arxivPapers = [], filter = 'all', requested = false;

async function fetchJson(file) {
    const response = await fetch(file + '?_=' + Date.now());   // skip stale caches
    if (!response.ok) throw new Error(file + ': HTTP ' + response.status);
    return response.json();
}

async function loadPublications() {
    if (requested) return;
    requested = true;
    pubStatus.textContent = 'Loading…';

    const [ads, arxiv] = await Promise.allSettled([
        fetchJson('publications.json'),
        fetchJson('arxiv_preprints.json'),
    ]);

    if (ads.status === 'rejected') {
        requested = false;   // try again on the next visit to this page
        pubStatus.innerHTML = 'The publication list could not be loaded. ' +
            '<a href="' + ADS_SEARCH + '" target="_blank">See it on NASA ADS</a>.';
        return;
    }

    adsPapers = (ads.value.papers || []).map(fromAds);
    showStats('adsStat', ads.value.stats);
    showUpdated(ads.value.meta);

    if (arxiv.status === 'fulfilled') {
        arxivPapers = (arxiv.value.papers || []).map(fromArxiv);
        showStats('arxivStat', arxiv.value.stats);
    }

    pubStatus.textContent = '';
    renderPublications();
}

function showStats(key, stats) {
    if (!stats) return;
    document.querySelectorAll('.stats dd').forEach(el => {
        if (key in el.dataset) el.textContent = stats[el.dataset[key]] ?? '—';
    });
}

function showUpdated(meta) {
    if (!meta || !meta.updated) return;
    document.getElementById('pub-updated').textContent =
        'Last updated ' + new Date(meta.updated).toUTCString() + ' · ' + (meta.source || 'NASA ADS');
}

/* ADS text is already HTML (<SUB>, &lt;). arXiv text is plain, so "6.5<z<13" must be escaped. */
function escapeHtml(text) {
    return String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

/* Both sources are turned into the same shape, so one function can draw either. */
function fromAds(p) {
    return {
        url:         p.bibcode ? ADS_URL + 'abs/' + encodeURIComponent(p.bibcode) : ADS_SEARCH,
        title:       p.title,
        authors:     p.authors || [],
        venue:       p.journal,
        year:        p.year,
        firstAuthor: p.first_author,
        refereed:    p.refereed,
        status:      p.refereed ? 'Refereed' : '',
        citations:   p.citations,
        arxiv:       p.arxiv,
        doi:         p.doi,
    };
}

function fromArxiv(p) {
    return {
        url:         p.arxiv_url,
        title:       escapeHtml(p.title),
        authors:     (p.authors || []).map(escapeHtml),
        venue:       escapeHtml(p.journal_ref || 'arXiv preprint'),
        year:        p.year,
        firstAuthor: p.first_author,
        status:      p.journal_ref ? 'Published' : 'Preprint',
        category:    p.primary_category,
        arxiv:       p.arxiv_id,
        doi:         p.doi,
    };
}

function selectPapers() {
    if (filter === 'arxiv')    return arxivPapers;
    if (filter === 'first')    return adsPapers.filter(p => p.firstAuthor);
    if (filter === 'refereed') return adsPapers.filter(p => p.refereed);

    // "All" adds only the preprints ADS does not list. arXiv IDs end in a version (v2); ADS IDs do not.
    const inAds = new Set(adsPapers.map(p => p.arxiv).filter(Boolean));
    return adsPapers.concat(arxivPapers.filter(p => !inAds.has(p.arxiv.replace(/v\d+$/, ''))));
}

function renderPublications() {
    const papers = selectPapers();
    if (!papers.length) {
        pubList.innerHTML = '<p>No papers match this filter.</p>';
        return;
    }
    const years = [...new Set(papers.map(p => p.year))].sort((a, b) => b - a);
    pubList.innerHTML = years.map(year =>
        '<h2 class="pub-year">' + year + '</h2>' +
        '<ul class="pubs">' + papers.filter(p => p.year === year).map(paperHtml).join('') + '</ul>'
    ).join('');

    const pictured = [...pubList.querySelectorAll('.zoom')].map(button => button.dataset.name);
    document.querySelector('#page-publications [data-thumb-credits]').innerHTML =
        pictured.length ? thumbCreditsHtml(pictured) : '';
}

function paperHtml(p) {
    const picture = PAPER_IMAGES[(p.arxiv || '').replace(/v\d+$/, '')];
    const meta = [
        '<em>' + p.venue + '</em>',
        p.firstAuthor && 'First author',
        p.status,
        p.citations && p.citations + (p.citations === 1 ? ' citation' : ' citations'),
        p.arxiv && link('https://arxiv.org/abs/' + p.arxiv, 'arXiv:' + p.arxiv),
        p.doi && link('https://doi.org/' + escapeHtml(p.doi), 'DOI'),
        p.category,
    ].filter(Boolean);

    return '<li>' + (picture ? zoomHtml(picture, '140px') : '') + '<div>' +
        '<a class="pub-title" href="' + p.url + '" target="_blank">' + p.title + '</a>' +
        '<p class="pub-authors">' + authorsHtml(p.authors) + '</p>' +
        '<p class="pub-meta">' + meta.map(item => '<span>' + item + '</span>').join('') + '</p>' +
    '</div></li>';
}

function authorsHtml(authors) {
    const shown = authors.slice(0, MAX_AUTHORS)
        .map(name => name.toLowerCase().includes('ortiz') ? '<b>' + name + '</b>' : name)
        .join(', ');
    return shown + (authors.length > MAX_AUTHORS ? ', <em>et al.</em>' : '');
}

document.querySelector('.filters').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    filter = button.dataset.filter;
    document.querySelectorAll('.filters button').forEach(b => b.setAttribute('aria-pressed', b === button));
    if (adsPapers.length) transition('to-list', renderPublications);
});

showPage();
