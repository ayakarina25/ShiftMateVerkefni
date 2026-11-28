const eventTypeInput = document.querySelector('#event-type');

if (eventTypeInput) {
  const eventFieldGroups = document.querySelectorAll('[data-event-fields]');
  const dateLabel = document.querySelector('#event-date-label');

  function updateEventFields(clearHiddenFields) {
    dateLabel.textContent = eventTypeInput.value === 'assignment' ? 'Deadline date' : 'Date';

    for (const group of eventFieldGroups) {
      const active = group.dataset.eventFields === eventTypeInput.value;
      group.hidden = !active;

      for (const input of group.querySelectorAll('input')) {
        input.required = active && input.dataset.required === 'true';
        if (clearHiddenFields && !active) {
          input.value = '';
        }
      }
    }
  }

  eventTypeInput.addEventListener('change', () => updateEventFields(true));
  updateEventFields(false);
}
