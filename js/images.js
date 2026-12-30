'use strict';

/*
 * Every picture on the site. To add one, save images/NAME-small.webp and images/NAME-large.webp,
 * add an entry here, and put <figure data-image="NAME"><figcaption>…</figcaption></figure> in index.html.
 * width and height are those of the large file. ESA requires the full credit to be shown.
 */
const IMAGES = {
    'abell-s1063': {
        title: 'Galaxy cluster Abell S1063', telescope: 'Webb NIRCam',
        credit: 'ESA/Webb, NASA & CSA, H. Atek, M. Zamani (ESA/Webb). Acknowledgement: R. Endsley',
        source: 'https://esawebb.org/images/potm2505a/',
    },
    'nep-field': {
        title: 'North Ecliptic Pole Time-Domain Field', telescope: 'Webb NIRCam and Hubble', width: 2000, height: 848,
        credit: 'NASA, ESA, CSA, A. Pagan (STScI) & R. Jansen (ASU)',
        source: 'https://esawebb.org/images/pearls2/',
    },
    'el-gordo': {
        title: 'Galaxy cluster El Gordo', telescope: 'Webb NIRCam', width: 2000, height: 2000,
        credit: 'NASA, ESA, CSA, J. Diego (Instituto de Física de Cantabria), B. Frye (University of Arizona), P. Kamieneski (Arizona State University), T. Carleton (Arizona State University), R. Windhorst (Arizona State University), A. Pagan (STScI), J. Summers (Arizona State University), J. D’Silva (University of Western Australia), A. Koekemoer (STScI), A. Robotham (University of Western Australia)',
        source: 'https://esawebb.org/images/elgordo1/',
    },
    'sn-h0pe': {
        title: 'Lensed supernova SN H0pe', telescope: 'Webb NIRCam', width: 1600, height: 1600,
        credit: 'NASA, ESA, CSA, STScI, B. Frye (University of Arizona), R. Windhorst (Arizona State University), S. Cohen (Arizona State University), J. D’Silva (University of Western Australia, Perth), A. Koekemoer (Space Telescope Science Institute), J. Summers (Arizona State University)',
        source: 'https://esawebb.org/images/H0pe/',
    },
    'ultra-deep-field': {
        title: 'Hubble Ultra Deep Field', telescope: 'Webb NIRCam and MIRI', width: 2000, height: 1693,
        credit: 'ESA/Webb, NASA & CSA, G. Östlin, P. G. Perez-Gonzalez, J. Melinder, the JADES Collaboration, the MIDIS collaboration, M. Zamani (ESA/Webb)',
        source: 'https://esawebb.org/images/potm2507a/',
    },
    'macsj0454': {
        title: 'Galaxy cluster MACS J0454.1−0300', telescope: 'Webb NIRCam and Hubble', width: 2000, height: 1934,
        credit: 'ESA/Webb, NASA & CSA, L. Furtak, S. Fujimoto',
        source: 'https://esawebb.org/images/potm2609a/',
    },
    'macs0416': {
        title: 'Galaxy cluster MACS0416', telescope: 'Webb NIRCam and Hubble', width: 2000, height: 1854,
        credit: 'NASA, ESA, CSA, STScI, J. Diego (Instituto de Física de Cantabria, Spain), J. D’Silva (U. Western Australia), A. Koekemoer (STScI), J. Summers & R. Windhorst (ASU), and H. Yan (U. Missouri)',
        source: 'https://esawebb.org/images/weic2327a/',
    },
    'mothra': {
        title: 'The lensed star Mothra', telescope: 'Webb NIRCam and Hubble', width: 945, height: 1668, small: 600,
        credit: 'NASA, ESA, CSA, STScI, J. Diego (Instituto de Física de Cantabria, Spain), J. D’Silva (U. Western Australia), A. Koekemoer (STScI), J. Summers & R. Windhorst (ASU), and H. Yan (U. Missouri)',
        source: 'https://esawebb.org/images/weic2327b/',
    },
    'cosmic-horseshoe': {
        title: 'The Cosmic Horseshoe', telescope: 'Hubble', width: 1080, height: 720, small: 700,
        credit: 'ESA/Hubble & NASA',
        source: 'https://esahubble.org/images/potw1151a/',
    },
    'smacs0723': {
        title: 'Webb’s First Deep Field, SMACS 0723', telescope: 'Webb NIRCam', width: 2000, height: 2041,
        credit: 'NASA, ESA, CSA, and STScI',
        source: 'https://esawebb.org/images/weic2209a/',
    },
    'vv191': {
        title: 'Galaxy pair VV 191', telescope: 'Webb NIRCam and Hubble', width: 1858, height: 1836,
        credit: 'NASA, ESA, CSA, Rogier Windhorst (ASU), William Keel (University of Alabama), Stuart Wyithe (University of Melbourne), JWST PEARLS Team, Alyssa Pagan (STScI)',
        source: 'https://esawebb.org/images/VV191a/',
    },
    'lensed-spiral': {
        title: 'A spiral galaxy bent into an Einstein ring', telescope: 'Webb NIRCam and Hubble', width: 1146, height: 1146,
        credit: 'ESA/Webb, NASA & CSA, G. Mahler. Acknowledgement: M. A. McDonald',
        source: 'https://esawebb.org/images/potm2503a/',
    },
};

/* Papers about an object pictured above, by arXiv ID. The picture appears beside the paper. */
const PAPER_IMAGES = {
    '2404.10709': 'nep-field',
    '2510.08801': 'el-gordo',
    '2309.07326': 'sn-h0pe',
    '2307.07579': 'macs0416',
    '2306.13037': 'smacs0723',
};
