// script.js - simple client-side validation and CSV download for demo
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('surveyForm');
  const downloadBtn = document.getElementById('downloadBtn');
  const clearBtn = document.getElementById('clearBtn');
  const status = document.getElementById('status');
  const whoRepairs = document.getElementById('whoRepairs');
  const whoRepairsOther = document.getElementById('whoRepairsOther');

  // Show/hide the "Other" text input when user picks "Other" in the select
  whoRepairs.addEventListener('change', () => {
    if (whoRepairs.value === 'other') {
      whoRepairsOther.style.display = 'block';
      whoRepairsOther.setAttribute('required', 'required'); // require input if Other selected
    } else {
      whoRepairsOther.style.display = 'none';
      whoRepairsOther.removeAttribute('required');
      whoRepairsOther.value = ''; // clear previous other text to avoid stale values
    }
  });

  // gather form values into an object
  function getFormData() {
    const fd = new FormData(form);
    const obj = {};
    for (let [k, v] of fd.entries()) {
      obj[k] = v;
    }
    // ensure keys exist for optional fields
    const keys = ['adoptedDetail','notAdoptedDetail','extraComments','whoRepairsOther'];
    keys.forEach(k => { if(!(k in obj)) obj[k] = ''; });
    // if user selected 'other' for whoRepairs, prefer the text value
    if (obj['whoRepairs'] === 'other' && obj['whoRepairsOther']) {
      obj['whoRepairs_full'] = `Other: ${obj['whoRepairsOther']}`;
    } else {
      obj['whoRepairs_full'] = obj['whoRepairs'];
    }
    return obj;
  }

  // simple required field check
  function validate() {
    if (!form.checkValidity()) {
      form.reportValidity();
      return false;
    }
    return true;
  }

  // convert object to CSV string with header
  function toCSV(obj) {
    const header = Object.keys(obj);
    const row = header.map(k => {
      // escape quotes, newlines
      return `"${String(obj[k] || '').replace(/"/g, '""').replace(/\n/g, ' ')}"`;
    });
    return header.join(',') + '\n' + row.join(',');
  }

  // download CSV file 
  function downloadCSV(csvText, filename='response.csv') {
    const blob = new Blob([csvText], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // existing download button handler
  downloadBtn.addEventListener('click', (e) => {
    status.textContent = '';
    if (!validate()) return;
    const data = getFormData();
    const csv = toCSV(data);
    downloadCSV(csv, `green-toe-response-${Date.now()}.csv`);
    status.textContent = 'Download started — save the CSV file for your records.';
  });

  // clear the form
  clearBtn.addEventListener('click', () => {
    form.reset();
    // hide any other input that might be visible
    whoRepairsOther.style.display = 'none';
    status.textContent = 'Form cleared.';
  });

  // Submit handling
  // When user clicks the Submit button (form submit), first validate.
  // it saves the response into localStorage
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    status.textContent = '';
    if (!validate()) return;
    const data = getFormData();

    try {
      const response = await fetch('/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      status.textContent = 'Submitted successfully to local server.';
    } catch (err) {
      try {
        const key = `greenToe_response_${Date.now()}`;
        localStorage.setItem(key, JSON.stringify(data));
        status.textContent = 'No local server found — response saved locally in your browser (localStorage).';
      } catch (lsErr) {
        status.textContent = 'Could not submit or save response locally. Check console for details.';
        console.error('Save failed', lsErr);
      }
      console.warn('Submit attempt failed (server may not be running)', err);
    }
  });
});