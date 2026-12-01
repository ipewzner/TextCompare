// DOM Elements
const textLeft = document.getElementById('text-left');
const textRight = document.getElementById('text-right');
const countLeft = document.getElementById('count-left');
const countRight = document.getElementById('count-right');
const resultsSection = document.getElementById('results-section');
const diffOutput = document.getElementById('diff-output');

const optIgnoreCase = document.getElementById('opt-ignore-case');
const optTrimSpaces = document.getElementById('opt-trim-spaces');

const btnCompare = document.getElementById('btn-compare');
const btnSwap = document.getElementById('btn-swap');
const btnClear = document.getElementById('btn-clear');
const btnSample = document.getElementById('btn-sample');

const viewSplitBtn = document.getElementById('view-split');
const viewUnifiedBtn = document.getElementById('view-unified');

let currentView = 'split'; // 'split' | 'unified'
let lastDiffData = null;

// Update character and line counters
function updateCounts() {
    const lVal = textLeft.value;
    const rVal = textRight.value;
    const lLines = lVal ? lVal.split('\n').length : 0;
    const rLines = rVal ? rVal.split('\n').length : 0;
    countLeft.textContent = `${lLines} lines | ${lVal.length} chars`;
    countRight.textContent = `${rLines} lines | ${rVal.length} chars`;
}

textLeft.addEventListener('input', updateCounts);
textRight.addEventListener('input', updateCounts);

// Escape HTML characters to prevent XSS
function escapeHtml(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Normalize text based on active checkboxes
function normalize(str) {
    let res = str;
    if (optTrimSpaces.checked) res = res.trim();
    if (optIgnoreCase.checked) res = res.toLowerCase();
    return res;
}

// Longest Common Subsequence (LCS) algorithm for arrays
function computeLCS(arrA, arrB, compareFn) {
    const m = arrA.length;
    const n = arrB.length;
    const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));

    for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
            if (compareFn(arrA[i], arrB[j])) {
                dp[i][j] = dp[i + 1][j + 1] + 1;
            } else {
                dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
            }
        }
    }

    const result = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
        if (compareFn(arrA[i], arrB[j])) {
            result.push({ type: 'same', left: arrA[i], right: arrB[j], leftIdx: i + 1, rightIdx: j + 1 });
            i++;
            j++;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            result.push({ type: 'rem', left: arrA[i], leftIdx: i + 1 });
            i++;
        } else {
            result.push({ type: 'add', right: arrB[j], rightIdx: j + 1 });
            j++;
        }
    }
    while (i < m) {
        result.push({ type: 'rem', left: arrA[i], leftIdx: i + 1 });
        i++;
    }
    while (j < n) {
        result.push({ type: 'add', right: arrB[j], rightIdx: j + 1 });
        j++;
    }
    return result;
}

// Word-level diff highlight inside modified lines
function highlightWordDiff(oldStr, newStr) {
    const tokensA = oldStr.split(/(\s+)/);
    const tokensB = newStr.split(/(\s+)/);

    if (tokensA.length * tokensB.length > 2500) {
        return { leftHtml: escapeHtml(oldStr), rightHtml: escapeHtml(newStr) };
    }

    const ops = computeLCS(tokensA, tokensB, (a, b) => normalize(a) === normalize(b));
    let leftHtml = '';
    let rightHtml = '';

    for (const op of ops) {
        if (op.type === 'same') {
            leftHtml += escapeHtml(op.left);
            rightHtml += escapeHtml(op.right);
        } else if (op.type === 'rem') {
            leftHtml += `<mark class="word-rem">${escapeHtml(op.left)}</mark>`;
        } else if (op.type === 'add') {
            rightHtml += `<mark class="word-add">${escapeHtml(op.right)}</mark>`;
        }
    }
    return { leftHtml, rightHtml };
}

// Run comparison and update statistics
function runCompare() {
    const linesA = textLeft.value.split('\n');
    const linesB = textRight.value.split('\n');

    const rawOps = computeLCS(linesA, linesB, (a, b) => normalize(a) === normalize(b));

    let addedCount = 0;
    let removedCount = 0;
    let sameCount = 0;

    rawOps.forEach(op => {
        if (op.type === 'add') addedCount++;
        else if (op.type === 'rem') removedCount++;
        else sameCount++;
    });

    document.getElementById('stat-added').textContent = `+${addedCount} Added`;
    document.getElementById('stat-removed').textContent = `-${removedCount} Removed`;
    document.getElementById('stat-unchanged').textContent = `${sameCount} Unchanged`;

    lastDiffData = rawOps;
    renderDiff();
    resultsSection.classList.add('visible');
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Render results based on active view mode
function renderDiff() {
    if (!lastDiffData) return;

    if (currentView === 'split') {
        renderSplitView(lastDiffData);
    } else {
        renderUnifiedView(lastDiffData);
    }
}

function renderSplitView(ops) {
    const rows = [];
    let i = 0;

    while (i < ops.length) {
        const op = ops[i];

        if (op.type === 'same') {
            rows.push(`
                <tr>
                    <td class="line-num">${op.leftIdx}</td>
                    <td class="line-content" dir="auto">${escapeHtml(op.left)}</td>
                    <td class="line-num line-divider">${op.rightIdx}</td>
                    <td class="line-content" dir="auto">${escapeHtml(op.right)}</td>
                </tr>
            `);
            i++;
        } else {
            // Pair consecutive removed and added lines side-by-side
            const rems = [];
            const adds = [];
            while (i < ops.length && ops[i].type !== 'same') {
                if (ops[i].type === 'rem') rems.push(ops[i]);
                else adds.push(ops[i]);
                i++;
            }

            const maxLen = Math.max(rems.length, adds.length);
            for (let k = 0; k < maxLen; k++) {
                const r = rems[k];
                const a = adds[k];

                let leftHtml = r ? escapeHtml(r.left) : '';
                let rightHtml = a ? escapeHtml(a.right) : '';

                if (r && a) {
                    const highlighted = highlightWordDiff(r.left, a.right);
                    leftHtml = highlighted.leftHtml;
                    rightHtml = highlighted.rightHtml;
                }

                rows.push(`
                    <tr>
                        <td class="line-num">${r ? r.leftIdx : ''}</td>
                        <td class="line-content ${r ? 'cell-rem' : 'cell-empty'}" dir="auto">${leftHtml}</td>
                        <td class="line-num line-divider">${a ? a.rightIdx : ''}</td>
                        <td class="line-content ${a ? 'cell-add' : 'cell-empty'}" dir="auto">${rightHtml}</td>
                    </tr>
                `);
            }
        }
    }

    diffOutput.innerHTML = `<table class="diff-table"><tbody>${rows.join('')}</tbody></table>`;
}

function renderUnifiedView(ops) {
    const html = ops.map(op => {
        if (op.type === 'same') {
            return `
                <div class="unified-row">
                    <div class="unified-num">${op.leftIdx}</div>
                    <div class="unified-num">${op.rightIdx}</div>
                    <div class="unified-sign"> </div>
                    <div class="unified-text" dir="auto">${escapeHtml(op.left)}</div>
                </div>
            `;
        } else if (op.type === 'rem') {
            return `
                <div class="unified-row cell-rem">
                    <div class="unified-num">${op.leftIdx}</div>
                    <div class="unified-num"></div>
                    <div class="unified-sign">-</div>
                    <div class="unified-text" dir="auto">${escapeHtml(op.left)}</div>
                </div>
            `;
        } else {
            return `
                <div class="unified-row cell-add">
                    <div class="unified-num"></div>
                    <div class="unified-num">${op.rightIdx}</div>
                    <div class="unified-sign">+</div>
                    <div class="unified-text" dir="auto">${escapeHtml(op.right)}</div>
                </div>
            `;
        }
    }).join('');

    diffOutput.innerHTML = html;
}

// Event Listeners
btnCompare.addEventListener('click', runCompare);

btnSwap.addEventListener('click', () => {
    const temp = textLeft.value;
    textLeft.value = textRight.value;
    textRight.value = temp;
    updateCounts();
    if (resultsSection.classList.contains('visible')) runCompare();
});

btnClear.addEventListener('click', () => {
    textLeft.value = '';
    textRight.value = '';
    updateCounts();
    resultsSection.classList.remove('visible');
    lastDiffData = null;
});

btnSample.addEventListener('click', () => {
    textLeft.value = `Hello world!
This is a simple text comparison tool.
It runs completely in your browser.
No data is sent to any server.
Version: 1.0`;

    textRight.value = `Hello world!
This is a fast and simple text comparison tool.
It runs 100% in your browser.
Your privacy is guaranteed.
Version: 2.0`;

    updateCounts();
    runCompare();
});

viewSplitBtn.addEventListener('click', () => {
    currentView = 'split';
    viewSplitBtn.classList.add('active');
    viewUnifiedBtn.classList.remove('active');
    renderDiff();
});

viewUnifiedBtn.addEventListener('click', () => {
    currentView = 'unified';
    viewUnifiedBtn.classList.add('active');
    viewSplitBtn.classList.remove('active');
    renderDiff();
});

optIgnoreCase.addEventListener('change', () => {
    if (resultsSection.classList.contains('visible')) runCompare();
});

optTrimSpaces.addEventListener('change', () => {
    if (resultsSection.classList.contains('visible')) runCompare();
});