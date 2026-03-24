/* ==========================================================
   Public API Playground — Application Logic
   Modular, async/await, no inline JS
   ========================================================== */

// ───────────────────────── DOM References ─────────────────────────
const $ = (sel) => document.querySelector(sel);

const dom = {
    // Dog
    dogResult: $('#dog-result'),
    btnDog: $('#btn-dog'),
    btnCopyUrl: $('#btn-copy-dog-url'),

    // Joke
    jokeResult: $('#joke-result'),
    btnJoke: $('#btn-joke'),
    btnNextJoke: $('#btn-next-joke'),

    // User
    userResult: $('#user-result'),
    btnUser: $('#btn-user'),

    // Posts
    postsResult: $('#posts-result'),
    btnPosts: $('#btn-posts'),

    // Modal
    modal: $('#post-modal'),
    modalTitle: $('#modal-title'),
    modalBody: $('#modal-body'),
    modalClose: $('#modal-close'),
};

// ───────────────────────── Utility Helpers ─────────────────────────

/**
 * Show a loading spinner inside a container.
 * @param {HTMLElement} container - The element to fill with spinner.
 */
function showLoading(container) {
    container.innerHTML = `
    <div class="loading">
      <div class="spinner"></div>
      <span>Loading…</span>
    </div>`;
}

/**
 * Show an error message inside a container.
 * @param {HTMLElement} container - The element to fill.
 * @param {string} message - Error text.
 */
function showError(container, message = 'Something went wrong. Please try again.') {
    container.innerHTML = `<p class="error-msg">⚠️ ${message}</p>`;
}

/**
 * Display a brief toast notification.
 * @param {string} text - Message to display.
 */
function showToast(text) {
    // Reuse or create the toast element
    let toast = $('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
}

// Stored dog URL for copy functionality
let currentDogUrl = '';

// All fetched posts (for modal lookup)
let cachedPosts = [];

// ───────────────────────── 1. Dog Image API ─────────────────────────

/**
 * Extract the breed name from a Dog CEO image URL.
 * URL pattern: https://images.dog.ceo/breeds/<breed>/image.jpg
 * @param {string} url
 * @returns {string} Formatted breed name.
 */
function extractBreed(url) {
    const parts = url.split('/');
    const breedIndex = parts.indexOf('breeds');
    if (breedIndex === -1 || breedIndex + 1 >= parts.length) return 'Unknown';
    // Breed segment may be "hound-afghan" → "Afghan Hound"
    return parts[breedIndex + 1]
        .split('-')
        .reverse()
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}

/**
 * Fetch a random dog image and display it.
 */
async function fetchDog() {
    showLoading(dom.dogResult);
    dom.btnCopyUrl.disabled = true;

    try {
        const res = await fetch('https://dog.ceo/api/breeds/image/random');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        currentDogUrl = data.message;
        const breed = extractBreed(currentDogUrl);

        dom.dogResult.innerHTML = `
      <div class="dog-display fade-in">
        <img src="${currentDogUrl}" alt="Random ${breed} dog" />
        <p class="dog-breed">${breed}</p>
      </div>`;

        dom.btnCopyUrl.disabled = false;
    } catch (err) {
        showError(dom.dogResult, err.message);
    }
}

/**
 * Copy the current dog image URL to the clipboard.
 */
async function copyDogUrl() {
    if (!currentDogUrl) return;
    try {
        await navigator.clipboard.writeText(currentDogUrl);
        showToast('Image URL copied!');
    } catch {
        showToast('Failed to copy — try manually.');
    }
}

// ───────────────────────── 2. Joke API ─────────────────────────

/**
 * Fetch a random joke and display it.
 */
async function fetchJoke() {
    showLoading(dom.jokeResult);

    try {
        const res = await fetch('https://v2.jokeapi.dev/joke/Any?type=twopart&safe-mode');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data.error) throw new Error(data.message || 'No joke found');

        dom.jokeResult.innerHTML = `
      <div class="joke-display fade-in">
        <p class="joke-setup">${data.setup}</p>
        <p class="joke-punchline">${data.delivery}</p>
      </div>`;

        dom.btnNextJoke.disabled = false;
    } catch (err) {
        showError(dom.jokeResult, err.message);
    }
}

// ───────────────────────── 3. Random User API ─────────────────────────

/**
 * Fetch a random user and display their profile.
 */
async function fetchUser() {
    showLoading(dom.userResult);

    try {
        const res = await fetch('https://randomuser.me/api/');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const user = data.results[0];

        const fullName = `${user.name.title} ${user.name.first} ${user.name.last}`;

        dom.userResult.innerHTML = `
      <div class="user-display fade-in">
        <img src="${user.picture.large}" alt="${fullName}" />
        <p class="user-name">${fullName}</p>
        <ul class="user-details">
          <li>📧 <span>${user.email}</span></li>
          <li>🌍 <span>${user.location.country}</span></li>
          <li>🎂 <span>Age ${user.dob.age}</span></li>
          <li>📞 <span>${user.phone}</span></li>
        </ul>
      </div>`;
    } catch (err) {
        showError(dom.userResult, err.message);
    }
}

// ───────────────────────── 4. Posts API ─────────────────────────

/**
 * Fetch posts from JSONPlaceholder and display the first 5.
 */
async function fetchPosts() {
    showLoading(dom.postsResult);

    try {
        const res = await fetch('https://jsonplaceholder.typicode.com/posts');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        // Cache all posts for modal look-ups, display first 5
        cachedPosts = data;
        const posts = data.slice(0, 5);

        const listItems = posts
            .map(
                (p) =>
                    `<li data-post-id="${p.id}" tabindex="0">${p.title}</li>`
            )
            .join('');

        dom.postsResult.innerHTML = `<ul class="posts-list fade-in">${listItems}</ul>`;

        // Attach click listeners to each post item
        dom.postsResult.querySelectorAll('.posts-list li').forEach((li) => {
            li.addEventListener('click', () => openPostModal(Number(li.dataset.postId)));
            li.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') openPostModal(Number(li.dataset.postId));
            });
        });
    } catch (err) {
        showError(dom.postsResult, err.message);
    }
}

/**
 * Open a modal showing the full body of a post.
 * @param {number} id - Post ID.
 */
function openPostModal(id) {
    const post = cachedPosts.find((p) => p.id === id);
    if (!post) return;

    dom.modalTitle.textContent = post.title;
    dom.modalBody.textContent = post.body;
    dom.modal.classList.add('active');
}

/**
 * Close the post modal.
 */
function closePostModal() {
    dom.modal.classList.remove('active');
}

// ───────────────────────── Event Listeners ─────────────────────────

dom.btnDog.addEventListener('click', fetchDog);
dom.btnCopyUrl.addEventListener('click', copyDogUrl);
dom.btnJoke.addEventListener('click', fetchJoke);
dom.btnNextJoke.addEventListener('click', fetchJoke); // Same action, just next
dom.btnUser.addEventListener('click', fetchUser);
dom.btnPosts.addEventListener('click', fetchPosts);

// Modal close events
dom.modalClose.addEventListener('click', closePostModal);
dom.modal.addEventListener('click', (e) => {
    // Close when clicking the overlay outside the content
    if (e.target === dom.modal) closePostModal();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePostModal();
});
