const fs = require('fs');
const path = require('path');

(async () => {
  const filePath = 'C:\\Users\\Hi\\OneDrive\\Pictures\\Screenshots\\Screenshot 2025-09-08 160230.png';
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiaWF0IjoxNzk1MzY0NjMxLCJleHAiOjE3OTU5Njk0MzF9.7lmzlUSzjGZZGOdfnxKVle8M5v5Wgvfx8LWbe9LAuHQ';

  const form = new FormData();
  form.append('title', 'Test Calculator');
  form.append('category', 'Electronics');
  form.append('type', 'Lost');
  form.append('description', 'Scientific calculator left in lab');
  form.append('location', 'CSE Lab 1');
  form.append('date', '2026-11-22');
  form.append('image', new Blob([fs.readFileSync(filePath)], { type: 'image/png' }), path.basename(filePath));

  const res = await fetch('http://localhost:5000/api/items', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  console.log('Status:', res.status);
  console.log(await res.text());
})();
