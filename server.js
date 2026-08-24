const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data', 'data.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

// Hardcoded teacher credentials (simple auth for demo purposes)
const TEACHER = { username: 'teacher', password: '1234' };

// ---------- Helper functions to read/write JSON "database" ----------
function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}
function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function sendJSON(res, statusCode, obj) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

function getBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { resolve({}); }
    });
  });
}

// Serve static files (html, css, js) from /public
function serveStatic(req, res, pathname) {
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.join(PUBLIC_DIR, filePath);

  const ext = path.extname(filePath);
  const contentTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript'
  };

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'text/plain' });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  // ---------- LOGIN ----------
  if (pathname === '/api/login' && req.method === 'POST') {
    const { username, password } = await getBody(req);
    if (username === TEACHER.username && password === TEACHER.password) {
      return sendJSON(res, 200, { success: true });
    }
    return sendJSON(res, 401, { success: false, message: 'Invalid credentials' });
  }

  // ---------- STUDENT LIST / ADD ----------
  if (pathname === '/api/students' && req.method === 'GET') {
    const data = readData();
    return sendJSON(res, 200, data.students);
  }

  if (pathname === '/api/students' && req.method === 'POST') {
    const data = readData();
    const { name, roll } = await getBody(req);
    if (!name || !roll) return sendJSON(res, 400, { message: 'Name and roll number required' });

    const newStudent = {
      id: data.students.length ? Math.max(...data.students.map(s => s.id)) + 1 : 1,
      name,
      roll
    };
    data.students.push(newStudent);
    writeData(data);
    return sendJSON(res, 200, newStudent);
  }

  // ---------- DELETE STUDENT ----------
  if (pathname.startsWith('/api/students/') && req.method === 'DELETE') {
    const id = parseInt(pathname.split('/').pop());
    const data = readData();
    data.students = data.students.filter(s => s.id !== id);
    data.attendance = data.attendance.filter(a => a.studentId !== id);
    writeData(data);
    return sendJSON(res, 200, { success: true });
  }

  // ---------- MARK ATTENDANCE ----------
  if (pathname === '/api/attendance' && req.method === 'POST') {
    const data = readData();
    const { date, records } = await getBody(req);
    if (!date || !records) return sendJSON(res, 400, { message: 'Date and records required' });

    // Remove existing attendance for that date so re-marking overwrites, not duplicates
    data.attendance = data.attendance.filter(a => a.date !== date);
    records.forEach(r => {
      data.attendance.push({ date, studentId: r.studentId, status: r.status });
    });

    writeData(data);
    return sendJSON(res, 200, { success: true });
  }

  // ---------- GET ATTENDANCE FOR A DATE ----------
  if (pathname.startsWith('/api/attendance/') && req.method === 'GET') {
    const date = decodeURIComponent(pathname.split('/').pop());
    const data = readData();
    const dayRecords = data.attendance.filter(a => a.date === date);
    return sendJSON(res, 200, dayRecords);
  }

  // ---------- REPORT: attendance percentage per student ----------
  if (pathname === '/api/report' && req.method === 'GET') {
    const data = readData();
    const totalDays = new Set(data.attendance.map(a => a.date)).size;

    const report = data.students.map(student => {
      const studentRecords = data.attendance.filter(a => a.studentId === student.id);
      const presentDays = studentRecords.filter(a => a.status === 'Present').length;
      const percentage = totalDays > 0 ? parseFloat(((presentDays / totalDays) * 100).toFixed(1)) : 0.0;

      return {
        id: student.id,
        name: student.name,
        roll: student.roll,
        presentDays,
        totalDays,
        percentage,
        isDefaulter: percentage < 75 && totalDays > 0
      };
    });

    return sendJSON(res, 200, report);
  }

  // ---------- FALLBACK: serve static frontend files ----------
  if (req.method === 'GET') {
    return serveStatic(req, res, pathname);
  }

  sendJSON(res, 404, { message: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`Attendance System running at http://localhost:${PORT}`);
});
