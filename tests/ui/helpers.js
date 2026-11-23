function el(id) {
  return document.getElementById(id);
}
function check(ok, message) {
  if (!ok) throw new Error(message);
}
async function until(predicate, message) {
  for (let i = 0; i < 120; i++) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(message);
}
function edit(id, value) {
  el(id).value = value;
  el(id).dispatchEvent(new Event('input', { bubbles: true }));
}
async function project(action, data) {
  const token = document.querySelector('meta[name="mw-token"]').content;
  const res = await fetch('/api/projects/' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-MW-Token': token },
    body: JSON.stringify(data),
  });
  check(res.ok, 'Project request failed: ' + action);
  return res.json();
}
async function chooseProject(name) {
  el('projectOpenBtn').click();
  const row = () =>
    [...document.querySelectorAll('#projectList .merge-row')].find(
      (r) => r.querySelector('.merge-name').textContent === name,
    );
  await until(row, 'Missing project ' + name);
  row().querySelector('button').click();
}

window.workbenchTest = { el, edit, check, until, chooseProject, project };
