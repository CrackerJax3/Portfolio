// Mobile Menu Toggle
const menuBtn = document.querySelector('.mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');

menuBtn.addEventListener('click', () => {
    navLinks.classList.toggle('active');
});

// Smooth Scrolling
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth'
            });
            // Close mobile menu if open
            navLinks.classList.remove('active');
        }
    });
});

// Close mobile menu when clicking outside
document.addEventListener('click', (e) => {
    if (!menuBtn.contains(e.target) && !navLinks.contains(e.target)) {
        navLinks.classList.remove('active');
    }
});

// Function to extract Etsy listing ID from URL
function getEtsyListingId(url) {
    const match = url.match(/listing\/(\d+)/);
    return match ? match[1] : null;
}

// Function to fetch Etsy product image
async function fetchEtsyProductImage(listingId) {
    try {
        // Using Etsy's public API endpoint
        const response = await fetch(`https://openapi.etsy.com/v3/application/listings/${listingId}/images`, {
            headers: {
                'x-api-key': 'x58yqz1v37j9oibd849re2tv' // You'll need to replace this with your actual Etsy API key
            }
        });
        const data = await response.json();
        return data.results[0].url_fullxfull; // Get the full-size image URL
    } catch (error) {
        console.error('Error fetching Etsy image:', error);
        return null;
    }
}

// Function to update product images
async function updateProductImages() {
    const productCards = document.querySelectorAll('.project-card');
    
    for (const card of productCards) {
        const link = card.querySelector('a.project-link');
        if (link && link.href.includes('etsy.com')) {
            const listingId = getEtsyListingId(link.href);
            if (listingId) {
                const img = card.querySelector('img');
                if (img) {
                    const imageUrl = await fetchEtsyProductImage(listingId);
                    if (imageUrl) {
                        img.src = imageUrl;
                        img.onerror = () => {
                            // Fallback to local image if Etsy image fails to load
                            img.src = img.getAttribute('data-fallback-src') || './public/placeholder.jpg';
                        };
                    }
                }
            }
        }
    }
}

// Call the function when the page loads
document.addEventListener('DOMContentLoaded', updateProductImages);

// Auto-load thumbnails from project thumbnail folders.
// Drop any file named "thumbnail.ext" into a project's thumbnail/ folder
// and it will appear automatically. Supported: jpg, jpeg, png, webp, gif, mp4, webm
const IMAGE_EXTS = ['jpg', 'JPG', 'jpeg', 'png', 'PNG', 'webp', 'gif'];
const VIDEO_EXTS = ['mp4', 'webm'];

async function findThumbnail(dir) {
    const exts = [...IMAGE_EXTS, ...VIDEO_EXTS];
    for (const ext of exts) {
        const src = `${dir}/thumbnail.${ext}`;
        try {
            const res = await fetch(src, { method: 'HEAD' });
            if (res.ok) return { src, isVideo: VIDEO_EXTS.includes(ext) };
        } catch {}
    }
    return null;
}

async function loadProjectThumbnails() {
    const cards = document.querySelectorAll('.project-card[data-thumbnail], .project-card[data-thumbnail-dir]');
    await Promise.all([...cards].map(async card => {
        let src, isVideo;

        const direct = card.getAttribute('data-thumbnail');
        if (direct) {
            src = direct;
            isVideo = VIDEO_EXTS.some(e => direct.toLowerCase().endsWith('.' + e));
        } else {
            const dir = card.getAttribute('data-thumbnail-dir');
            const result = await findThumbnail(dir);
            if (!result) return;
            src = result.src;
            isVideo = result.isVideo;
        }

        let media;
        if (isVideo) {
            media = document.createElement('video');
            media.loop = true;
            media.autoplay = true;
            media.muted = true;
            media.playsInline = true;
        } else {
            media = document.createElement('img');
            media.alt = card.querySelector('h3')?.textContent || '';
        }
        media.src = src;
        card.insertBefore(media, card.firstElementChild);
    }));
}

document.addEventListener('DOMContentLoaded', loadProjectThumbnails);

// Hero banner — drop a photo into hero-banner/ and run npm run scan.
// The photo fills the landing section only and scrolls away with it; the rest of
// the page sits on the plain page background. Videos in hero-banner/ are ignored.
async function loadHeroBanner() {
    try { sessionStorage.removeItem('page-bg'); } catch { /* storage blocked */ }
    try {
        const res = await fetch('hero-banner/manifest.json');
        if (!res.ok) return;
        const files = await res.json();
        const videoExts = ['.mp4', '.webm', '.MP4', '.WEBM'];
        const imageFile = files.find(f => !videoExts.some(ext => f.endsWith(ext)));
        const homeSection = document.getElementById('home');
        if (!imageFile || !homeSection) return;

        const src = new URL('hero-banner/' + encodeURIComponent(imageFile), location.href).href;
        homeSection.style.backgroundImage =
            `linear-gradient(rgba(0,0,0,0.32), rgba(0,0,0,0.32)), url('${src}')`;
        homeSection.classList.add('has-banner');
        updateNavOverHero();
    } catch { /* keep the plain background */ }
}

// Nav sits clear over the hero photo, then turns into a solid bar once the
// photo has scrolled away (or right away when there is no photo).
function updateNavOverHero() {
    const nav = document.querySelector('nav');
    const home = document.getElementById('home');
    if (!nav || !home) return;
    const overPhoto = home.classList.contains('has-banner') &&
        window.scrollY < home.offsetHeight - nav.offsetHeight;
    nav.classList.toggle('solid', !overPhoto);
}

window.addEventListener('scroll', updateNavOverHero, { passive: true });
window.addEventListener('resize', updateNavOverHero);
document.addEventListener('DOMContentLoaded', updateNavOverHero);
document.addEventListener('DOMContentLoaded', loadHeroBanner);