const API_BASE = 'http://localhost:3000';

// Tab switching
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const tabName = tab.dataset.tab;

    // Update active tab
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach((c) => c.classList.remove('active'));

    tab.classList.add('active');
    document.getElementById(tabName).classList.add('active');
  });
});

// Check API health
async function checkHealth() {
  try {
    const response = await fetch(`${API_BASE}/health`);
    const data = await response.json();
    document.getElementById('api-status').textContent = data.status === 'healthy' ? '✓ Online' : '✗ Offline';
    document.getElementById('api-status').style.color = data.status === 'healthy' ? '#28a745' : '#dc3545';
  } catch (error) {
    document.getElementById('api-status').textContent = '✗ Offline';
    document.getElementById('api-status').style.color = '#dc3545';
  }
}

// Load overview statistics
async function loadOverview() {
  try {
    // Get sessions count
    const sessionsResponse = await fetch(`${API_BASE}/api/attendance/sessions?limit=1000`);
    const sessionsData = await sessionsResponse.json();

    document.getElementById('total-sessions').textContent = sessionsData.pagination.total;

    // Calculate total records and average attendance
    let totalRecords = 0;
    let totalPresent = 0;
    let totalLate = 0;

    for (const session of sessionsData.sessions) {
      const sessionResponse = await fetch(`${API_BASE}/api/reports/session/${session.id}`);
      const sessionData = await sessionResponse.json();

      totalRecords += sessionData.stats.total;
      totalPresent += sessionData.stats.present;
      totalLate += sessionData.stats.late;
    }

    document.getElementById('total-records').textContent = totalRecords;

    const avgAttendance = totalRecords > 0 ? ((totalPresent + totalLate) / totalRecords * 100).toFixed(1) : 0;
    document.getElementById('avg-attendance').textContent = `${avgAttendance}%`;

    // Show quick stats
    const statsHtml = `
      <div class="report-stats">
        <div class="report-stat">
          <div class="label">Present</div>
          <div class="value">${totalPresent}</div>
        </div>
        <div class="report-stat">
          <div class="label">Late</div>
          <div class="value">${totalLate}</div>
        </div>
        <div class="report-stat">
          <div class="label">Absent</div>
          <div class="value">${totalRecords - totalPresent - totalLate}</div>
        </div>
      </div>
    `;

    document.getElementById('quick-stats-content').innerHTML = statsHtml;
  } catch (error) {
    console.error('Error loading overview:', error);
    document.getElementById('quick-stats-content').innerHTML = `<p class="error">Error loading statistics: ${error.message}</p>`;
  }
}

// Load member report
async function loadMemberReport() {
  const memberId = document.getElementById('member-id').value.trim();

  if (!memberId) {
    alert('Please enter a member ID');
    return;
  }

  const content = document.getElementById('member-report-content');
  content.innerHTML = '<p class="loading">Loading member report...</p>';

  try {
    const response = await fetch(`${API_BASE}/api/reports/member/${memberId}`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    const statsHtml = `
      <div class="report-stats">
        <div class="report-stat">
          <div class="label">Total Sessions</div>
          <div class="value">${data.totalSessions}</div>
        </div>
        <div class="report-stat">
          <div class="label">Present</div>
          <div class="value">${data.present}</div>
        </div>
        <div class="report-stat">
          <div class="label">Late</div>
          <div class="value">${data.late}</div>
        </div>
        <div class="report-stat">
          <div class="label">Absent</div>
          <div class="value">${data.absent}</div>
        </div>
        <div class="report-stat">
          <div class="label">Attendance Rate</div>
          <div class="value">${data.attendanceRate}%</div>
        </div>
      </div>

      <h3>Recent Attendance (${data.records.length} records)</h3>
      <table>
        <thead>
          <tr>
            <th>Session Type</th>
            <th>Scheduled At</th>
            <th>Status</th>
            <th>Check In</th>
          </tr>
        </thead>
        <tbody>
          ${data.records.slice(0, 20).map((record) => `
            <tr>
              <td>${record.sessionRef.sessionType}</td>
              <td>${new Date(record.sessionRef.scheduledAt).toLocaleString()}</td>
              <td><span class="status-badge status-${record.status}">${record.status}</span></td>
              <td>${record.checkInAt ? new Date(record.checkInAt).toLocaleTimeString() : '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    content.innerHTML = statsHtml;
  } catch (error) {
    content.innerHTML = `<p class="error">Error loading member report: ${error.message}</p>`;
  }
}

// Load community report
async function loadCommunityReport() {
  const communityId = document.getElementById('community-id').value.trim();

  if (!communityId) {
    alert('Please enter a community ID');
    return;
  }

  const content = document.getElementById('community-report-content');
  content.innerHTML = '<p class="loading">Loading community report...</p>';

  try {
    const [reportResponse, retentionResponse] = await Promise.all([
      fetch(`${API_BASE}/api/reports/community/${communityId}`),
      fetch(`${API_BASE}/api/reports/retention/${communityId}`),
    ]);

    if (!reportResponse.ok || !retentionResponse.ok) {
      throw new Error('Failed to fetch reports');
    }

    const report = await reportResponse.json();
    const retention = await retentionResponse.json();

    const html = `
      <div class="report-stats">
        <div class="report-stat">
          <div class="label">Total Sessions</div>
          <div class="value">${report.totalSessions}</div>
        </div>
        <div class="report-stat">
          <div class="label">Total Members</div>
          <div class="value">${report.totalMembers}</div>
        </div>
        <div class="report-stat">
          <div class="label">Attendance Rate</div>
          <div class="value">${report.stats.attendanceRate}%</div>
        </div>
      </div>

      <h3>Attendance Breakdown</h3>
      <div class="report-stats">
        <div class="report-stat">
          <div class="label">Present</div>
          <div class="value">${report.stats.present}</div>
        </div>
        <div class="report-stat">
          <div class="label">Late</div>
          <div class="value">${report.stats.late}</div>
        </div>
        <div class="report-stat">
          <div class="label">Absent</div>
          <div class="value">${report.stats.absent}</div>
        </div>
      </div>

      <h3>Member Retention</h3>
      <div class="report-stats">
        <div class="report-stat">
          <div class="label">High (>75%)</div>
          <div class="value">${retention.retentionBuckets.high}</div>
        </div>
        <div class="report-stat">
          <div class="label">Medium (50-75%)</div>
          <div class="value">${retention.retentionBuckets.medium}</div>
        </div>
        <div class="report-stat">
          <div class="label">Low (25-50%)</div>
          <div class="value">${retention.retentionBuckets.low}</div>
        </div>
        <div class="report-stat">
          <div class="label">Very Low (<25%)</div>
          <div class="value">${retention.retentionBuckets.veryLow}</div>
        </div>
      </div>
    `;

    content.innerHTML = html;
  } catch (error) {
    content.innerHTML = `<p class="error">Error loading community report: ${error.message}</p>`;
  }
}

// Load sessions
async function loadSessions() {
  const communityId = document.getElementById('session-community').value.trim();
  const content = document.getElementById('sessions-content');

  content.innerHTML = '<p class="loading">Loading sessions...</p>';

  try {
    const url = communityId
      ? `${API_BASE}/api/attendance/sessions?communityId=${communityId}&limit=50`
      : `${API_BASE}/api/attendance/sessions?limit=50`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    if (data.sessions.length === 0) {
      content.innerHTML = '<p class="info">No sessions found.</p>';
      return;
    }

    const html = `
      <table>
        <thead>
          <tr>
            <th>Community ID</th>
            <th>Type</th>
            <th>Scheduled At</th>
            <th>Attendance Count</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${data.sessions.map((session) => `
            <tr>
              <td>${session.communityId}</td>
              <td><span class="status-badge status-present">${session.sessionType}</span></td>
              <td>${new Date(session.scheduledAt).toLocaleString()}</td>
              <td>${session._count.attendanceRecords}</td>
              <td><button onclick="viewSession('${session.id}')">View</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    content.innerHTML = html;
  } catch (error) {
    content.innerHTML = `<p class="error">Error loading sessions: ${error.message}</p>`;
  }
}

// View individual session
async function viewSession(sessionId) {
  try {
    const response = await fetch(`${API_BASE}/api/reports/session/${sessionId}`);
    const data = await response.json();

    alert(`Session: ${data.session.sessionType}\nAttendance Rate: ${data.stats.attendanceRate}%\nPresent: ${data.stats.present}, Late: ${data.stats.late}, Absent: ${data.stats.absent}`);
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  checkHealth();
  loadOverview();

  // Refresh health every 30 seconds
  setInterval(checkHealth, 30000);
});
