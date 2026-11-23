(async () => {
  const { el, edit, check, until, chooseProject, project } = window.workbenchTest;
  const { saved } = await project('save', { name: 'Alpha', project: { text: 'Original' }, createOnly: true });
  await project('save', { name: 'Beta', project: { text: 'Second' }, createOnly: true });
  await chooseProject('Alpha');
  await until(() => el('editor').value === 'Original', 'Alpha did not open');
  await project('save', {
    id: saved.id,
    name: 'Alpha',
    project: { text: 'Other version' },
    baseUpdatedAt: saved.updatedAt,
  });
  edit('editor', 'My version');
  await until(() => el('projectStatus').textContent.includes('changed elsewhere'), 'Conflict was not detected');
  await chooseProject('Beta');
  await until(() => el('nameModal').classList.contains('open'), 'Conflict did not offer to save a copy');
  el('nameModalCancel').click();
  check(el('editor').value === 'My version', 'Cancel discarded local edits');
  await chooseProject('Beta');
  await until(() => el('nameModal').classList.contains('open'), 'Copy dialog did not reopen');
  el('nameModalInput').value = 'Alpha';
  el('nameModalOk').click();
  await until(() => el('toast').textContent.includes('already in use'), 'Existing name was not rejected');
  check(el('editor').value === 'My version', 'Name collision discarded local edits');
  await chooseProject('Beta');
  await until(() => el('nameModal').classList.contains('open'), 'Missing copy dialog after collision');
  el('nameModalInput').value = 'My copy';
  el('nameModalOk').click();
  await until(() => el('editor').value === 'Second', 'Switch did not finish after saving a copy');
  check((await project('open', { id: saved.id })).project.text === 'Other version', 'Original was overwritten');
  const { projects } = await project('list', {});
  const copy = projects.find((p) => p.name === 'My copy');
  check(copy && (await project('open', { id: copy.id })).project.text === 'My version', 'Copy lost local edits');
})();
