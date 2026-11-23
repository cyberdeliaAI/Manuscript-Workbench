(async () => {
  const { el, edit, check, until, chooseProject, project } = window.workbenchTest;
  const settings = await import(new URL('/static/js/ui/settings.js', window.location.href));
  const { state } = await import(new URL('/static/js/ui/state.js', window.location.href));
  await until(() => !state.settingsLoading, 'Startup settings are still loading');
  localStorage.setItem(
    'vp.py.settings',
    JSON.stringify({ lmProvider: 'custom', lmBase: 'http://localhost:8761/v1', lmApiKey: 'fake-old' }),
  );
  localStorage.removeItem('mwb.settings');
  await settings.loadSettings();
  check(el('lmApiKey').value === '', 'An unscoped legacy key was reused');
  check(
    !localStorage.getItem('vp.py.settings') && !localStorage.getItem('mwb.settings').includes('fake-old'),
    'Legacy key was retained',
  );
  const { saved } = await project('save', {
    name: 'Provider B',
    createOnly: true,
    project: { text: 'Draft', settings: { lmBase: 'http://localhost:8762/v1', lmProvider: 'custom' } },
  });
  const requests = [];
  const original = window.fetch;
  window.fetch = (path, options) => {
    if (path === '/api/lm_models' || path === '/api/lm_stream') {
      requests.push(JSON.parse(options.body));
      return Promise.resolve(
        path === '/api/lm_models'
          ? Response.json({ models: ['test'] })
          : new Response('{"t":"delta","text":"Revised"}\n{"t":"done"}\n'),
      );
    }
    return original(path, options);
  };
  edit('lmBase', 'http://localhost:8761/v1');
  edit('lmApiKey', 'fake-A');
  check(!Object.hasOwn(settings.getSettings(), 'lmApiKey'), 'Key entered the shared settings payload');
  el('lmTestBtn').click();
  check(requests.at(-1)?.api_key === 'fake-A', 'Provider A lost its key');
  await chooseProject(saved.name);
  await until(() => el('editor').value === 'Draft', 'Provider project did not open');
  check(el('lmApiKey').value === '', 'Project applied another provider’s key');
  el('detectModelBtn').click();
  check(requests.at(-1)?.api_key === '', 'Model detection sent the previous key');
  await until(() => el('lmModel').value === 'test', 'Model detection failed');
  el('rewriteWholeBtn').click();
  await until(() => el('applyPreviewBtn').disabled === false, 'Rewrite did not finish');
  check(requests.at(-1)?.api_key === '', 'Streaming sent the previous key');
  el('closePreviewBtn').click();
  edit('editor', 'Later draft');
  el('showPreviewBtn').click();
  el('applyPreviewBtn').click();
  check(el('editor').value === 'Later draft', 'A stale AI preview overwrote the draft');
  el('rebuildPreviewBtn').click();
  await until(
    () => el('beforeBox').textContent === 'Later draft' && !el('applyPreviewBtn').disabled,
    'AI preview did not regenerate',
  );
  el('applyPreviewBtn').click();
  check(el('editor').value === 'Revised', 'Could not apply fresh AI output');
  edit('lmBase', 'http://localhost:8761/other/v1');
  check(el('lmApiKey').value === 'fake-A', 'Returning to the same origin lost its key');
  edit('lmBase', 'https://localhost:8761/v1');
  check(el('lmApiKey').value === '', 'Key followed a change of scheme');
  edit('lmBase', 'localhost:8761/v1');
  check(el('lmApiKey').value === 'fake-A', 'Implicit HTTP did not select the original key');
  edit('lmApiKey', '');
  edit('lmBase', 'http://localhost:8762/v1');
  edit('lmBase', 'http://localhost:8761/v1');
  check(el('lmApiKey').value === '', 'A cleared key was restored');
})();
