(async () => {
  const { el, edit, check, until, chooseProject, project } = window.workbenchTest;
  edit('editor', 'Wait...');
  document.querySelector('[data-fix=ellipsis]').click();
  el('closePreviewBtn').click();
  edit('editor', 'New text...');
  el('showPreviewBtn').click();
  el('applyPreviewBtn').click();
  check(el('editor').value === 'New text...', 'Stale preview overwrote newer text');
  el('rebuildPreviewBtn').click();
  check(el('beforeBox').textContent === 'New text...', 'Preview was not rebuilt');
  el('applyPreviewBtn').click();
  check(el('editor').value === 'New text…', 'Fresh preview did not apply');
  // A new document with identical text still needs its own preview.
  await project('save', { name: 'Twin', project: { text: 'Twin...' }, createOnly: true });
  edit('editor', 'Twin...');
  document.querySelector('[data-fix=ellipsis]').click();
  el('closePreviewBtn').click();
  window.confirm = () => true;
  await chooseProject('Twin');
  await until(() => el('projectStatus').textContent.startsWith('Twin ·'), 'Twin did not open');
  el('showPreviewBtn').click();
  el('applyPreviewBtn').click();
  check(el('editor').value === 'Twin...', 'Preview was applied to another document with identical text');
})();
