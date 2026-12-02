const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function setup() {
    const elements = new Map();
    const element = () => ({
        style: {}, value: '', files: [], textContent: '', innerHTML: '', listeners: {},
        addEventListener(name, handler) { this.listeners[name] = handler; },
        classList: { add() {}, remove() {} },
        querySelector() { return { appendChild() {} }; },
        prepend() {}, setAttribute() {}, scrollIntoView() {},
    });
    const get = id => {
        if (!elements.has(id)) elements.set(id, element());
        return elements.get(id);
    };
    const notices = [];
    const context = vm.createContext({
        document: { getElementById: get, addEventListener() {}, createElement: element },
        window: {}, localStorage: { getItem() { return null; } },
        console, setTimeout() {},
        CareerAPI: { async aiAnalyzeResume() { return { success: false, error: 'Test error' }; } },
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8'), context);
    context.showNotification = (message, type) => notices.push({ message, type });
    context.compareJDSkills = () => {};
    context.displayPersonalizedRoadmap = () => {};
    context.initResumeUpload();
    return { context, get, notices };
}

test('drag-and-drop uploads the dropped file without an input FileList', async () => {
    const { context, get } = setup();
    const file = { name: 'RESUME.PDF', size: 1000, type: '' };
    let uploaded;
    context.CareerAPI.aiAnalyzeResume = async value => {
        uploaded = value;
        return { success: true, analysis_mode: 'local', notice: 'Local keyword check',
            data: { ats_score: 50, skills: ['Python'], missing_keywords: ['Docker'], recommendations: [] } };
    };
    get('uploadArea').listeners.drop({ preventDefault() {}, dataTransfer: { files: [file] } });
    assert.equal(get('resumeInput').files.length, 0);
    await context.analyzeResume();
    assert.equal(uploaded, file);
    assert.equal(get('analysisResults').style.display, 'block');
    assert.equal(get('analysisNotice').textContent, 'Local keyword check');
    assert.equal(get('analyzeBtn').disabled, false);
});

test('file picker selection and remove reset the selected resume', async () => {
    const { context, get, notices } = setup();
    get('resumeInput').listeners.change({ target: { files: [{ name: 'resume.docx', size: 500 }] } });
    assert.equal(get('resumePreview').style.display, 'block');
    get('removeFile').listeners.click();
    await context.analyzeResume();
    assert.equal(notices.at(-1).message, 'Please upload a resume first');
});

test('backend parsing errors are visible and duplicate submissions are blocked', async () => {
    const { context, get, notices } = setup();
    let finish;
    let calls = 0;
    context.CareerAPI.aiAnalyzeResume = () => {
        calls++;
        return new Promise(resolve => { finish = resolve; });
    };
    context.handleFileUpload({ name: 'resume.pdf', size: 500 });
    const pending = context.analyzeResume();
    assert.equal(get('analyzeBtn').disabled, true);
    await context.analyzeResume();
    assert.equal(calls, 1);
    finish({ success: false, error: 'This PDF is password-protected.' });
    await pending;
    assert.equal(notices.at(-1).message, 'This PDF is password-protected.');
    assert.equal(get('analyzeBtn').disabled, false);
});

test('invalid formats and oversized files cannot reuse a previous selection', async () => {
    const { context, notices } = setup();
    for (const file of [{ name: 'resume.doc', size: 1000 }, { name: 'resume.pdf', size: 6 * 1024 * 1024 }]) {
        context.handleFileUpload({ name: 'valid.pdf', size: 500 });
        context.handleFileUpload(file);
        assert.equal(notices.at(-1).type, 'error');
        await context.analyzeResume();
        assert.equal(notices.at(-1).message, 'Please upload a resume first');
    }
});

test('API client preserves actionable HTTP errors', async () => {
    const context = vm.createContext({
        window: {}, console, FormData,
        fetch: async () => ({ ok: false, json: async () => ({ detail: 'Not enough readable resume text.' }) }),
    });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/api.js'), 'utf8'), context);
    const result = await context.window.CareerAPI.aiAnalyzeResume(new Blob(['synthetic']), 'backend');
    assert.equal(result.success, false);
    assert.equal(result.error, 'Not enough readable resume text.');
});
