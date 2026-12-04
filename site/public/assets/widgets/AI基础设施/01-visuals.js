for (const diagram of document.querySelectorAll('[data-infra-switch]')) {
  const controls = diagram.querySelector('[data-infra-controls]');
  const reading = diagram.querySelector('[data-infra-reading]');
  const buttons = [...controls.querySelectorAll('button[data-infra-state]')];

  controls.addEventListener('click', (event) => {
    const selected = event.target.closest('button[data-infra-state]');
    if (!selected || selected.dataset.infraState === diagram.dataset.state) return;

    diagram.dataset.state = selected.dataset.infraState;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
    reading.textContent = selected.dataset.message;
  });

  controls.hidden = false;
}
