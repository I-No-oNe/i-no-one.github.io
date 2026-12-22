// Cursor Glow
const glow = document.getElementById('cursor-glow');
window.addEventListener('mousemove', e => {
    glow.style.setProperty('--x', e.clientX + 'px');
    glow.style.setProperty('--y', e.clientY + 'px');
});

// Scroll Reveal
const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
        if (e.isIntersecting) e.target.classList.add('active');
    });
}, {threshold: 0.1});
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// Markdown parsing
function parseMarkdownTable(text, sectionKeyword) {
    const lines = text.split('\n');
    const rows = [];
    let inSection = false;
    let passedHeader = false;

    for (const line of lines) {
        const trimmed = line.trim();

        if (/^#{1,3}\s/.test(trimmed) && trimmed.toLowerCase().includes(sectionKeyword.toLowerCase())) {
            inSection = true;
            passedHeader = false;
            continue;
        }

        if (inSection && /^#{1,3}\s/.test(trimmed)) break;
        if (!inSection || !trimmed.startsWith('|')) continue;
        if (trimmed.replace(/[\|\s\-:]/g, '') === '') continue;

        const cols = trimmed.split('|').map(c => c.trim()).filter(Boolean);
        if (cols.length < 2) continue;
        if (!passedHeader) {
            passedHeader = true;
            continue;
        }

        const name = cols[0].replace(/\*\*/g, '').replace(/`/g, '').trim();
        const desc = cols[1].replace(/\*\*/g, '').replace(/`/g, '').trim();
        rows.push([name, desc]);
    }
    return rows;
}

function renderTable(tbodyId, rows) {
    const tbody = document.getElementById(tbodyId);
    if (!rows.length) {
        tbody.innerHTML = '<tr><td colspan="2" class="table-status error">No data found.</td></tr>';
        return;
    }
    tbody.innerHTML = '';
    rows.forEach(([name, desc]) => {
        const tr = document.createElement('tr');
        const nameCell = document.createElement('td');
        nameCell.className = 'mod-name';
        nameCell.textContent = name;
        const descCell = document.createElement('td');
        descCell.textContent = desc;
        tr.append(nameCell, descCell);
        tbody.appendChild(tr);
    });
}

function renderError(tbodyId, msg) {
    const cell = document.createElement('td');
    cell.colSpan = 2;
    cell.className = 'table-status error';
    cell.textContent = `⚠ ${msg}`;
    const row = document.createElement('tr');
    row.appendChild(cell);
    document.getElementById(tbodyId).replaceChildren(row);
}

// Fetch README
fetch('https://raw.githubusercontent.com/I-No-oNe/No-oNe-Addon/refs/heads/main/README.MD')
    .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
    })
    .then(text => {
        renderTable('module-body', parseMarkdownTable(text, 'modules'));
        renderTable('command-body', parseMarkdownTable(text, 'commands'));
    })
    .catch(err => {
        renderError('module-body', 'Failed to load — ' + err.message);
        renderError('command-body', 'Failed to load — ' + err.message);
    });

// Fetch version
fetch('https://raw.githubusercontent.com/I-No-oNe/No-oNe-Addon/refs/heads/main/gradle.properties')
    .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
    })
    .then(text => {
        const match = text.match(/mod_version\s*=\s*([^\s\r\n]+)/);
        const version = match ? match[1].split('-')[0] : '?.?';
        document.getElementById('badge-version').textContent = 'V' + version;
    })
    .catch(() => {
        document.getElementById('badge-version').textContent = 'V?.?';
    });

function setFavicon(url) {
    let favicon = document.querySelector("link[rel='icon']") || document.createElement('link');
    favicon.rel = 'icon';
    favicon.sizes = '512x512';
    favicon.href = url;
    document.head.appendChild(favicon);
}

setFavicon('https://raw.githubusercontent.com/I-No-oNe/No-oNe-Addon/refs/heads/main/src/main/resources/assets/no-one-addon/icon.png');

// FAQ Accordion & Smooth Animation
const allDetails = document.querySelectorAll('.faq-list details');

allDetails.forEach(detail => {
    const content = detail.querySelector('.qa-content');
    const summary = detail.querySelector('summary');

    // Setup initial open state
    if (detail.hasAttribute('open')) {
        content.style.height = 'auto'; // Let it naturally flow initially
        content.style.opacity = '1';
        content.style.transform = 'translateY(0)';
    }

    summary.addEventListener('click', e => {
        e.preventDefault();
        const isOpen = detail.hasAttribute('open');

        // Smoothly close any other open accordions
        allDetails.forEach(otherDetail => {
            if (otherDetail !== detail && otherDetail.hasAttribute('open')) {
                const otherContent = otherDetail.querySelector('.qa-content');

                // Set explicit height before animating down
                otherContent.style.height = otherContent.scrollHeight + 'px';

                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        otherContent.style.height = '0px';
                        otherContent.style.opacity = '0';
                        otherContent.style.transform = 'translateY(-6px)';
                    });
                });

                setTimeout(() => {
                    otherDetail.removeAttribute('open');
                }, 320); // Match CSS transition duration
            }
        });

        // Toggle the clicked one
        if (isOpen) {
            // Set explicit height to transition from
            content.style.height = content.scrollHeight + 'px';

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    content.style.height = '0px';
                    content.style.opacity = '0';
                    content.style.transform = 'translateY(-6px)';
                });
            });

            setTimeout(() => {
                detail.removeAttribute('open');
            }, 320);

        } else {
            detail.setAttribute('open', '');

            content.style.height = '0px';
            content.style.opacity = '0';
            content.style.transform = 'translateY(-6px)';

            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    content.style.height = content.scrollHeight + 'px';
                    content.style.opacity = '1';
                    content.style.transform = 'translateY(0)';
                });
            });

            // Revert back to auto after animation so responsive sizing isn't broken
            setTimeout(() => {
                if (detail.hasAttribute('open')) {
                    content.style.height = 'auto';
                }
            }, 320);
        }
    });
});
