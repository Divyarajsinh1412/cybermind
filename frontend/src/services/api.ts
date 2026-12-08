/**
 * CyberMind API Client Service
 */

const API_BASE = '/api';

export const getAuthToken = (): string | null => {
  return localStorage.getItem('cybermind_token');
};

export const setAuthToken = (token: string) => {
  localStorage.setItem('cybermind_token', token);
};

export const removeAuthToken = () => {
  localStorage.removeItem('cybermind_token');
};

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const json = await response.json();

  if (!response.ok) {
    throw new Error(json.message || `Request failed with status ${response.status}`);
  }

  return json.data !== undefined ? json.data : json;
}

// 1. AUTHENTICATION
export const apiLogin = (credentials: { email: string; password: string }) =>
  request<{ token: string; user: any }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });

export const apiRegister = (userData: {
  fullName: string;
  email: string;
  password: string;
  roleName?: string;
  department?: string;
  rollNumber?: string;
  regNo?: string;
  semester?: number;
  course?: string;
}) =>
  request<{ token: string; user: any }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData),
  });

export const apiGetRoles = () => request<any[]>('/auth/roles');

export const apiGetMe = () => request<{ user: any }>('/auth/me');

export const apiGetSsoConfig = () => request<any>('/auth/sso/config');

// 2. ACADEMIC GUARDIAN
export const apiGetAcademicOverview = () => request<any>('/academic/overview');
export const apiGetLiveMonitoring = () => request<any>('/academic/monitoring/live');
export const apiGetLabs = () => request<any[]>('/academic/labs');
export const apiCreateLab = (data: {
  labName: string;
  roomNumber?: string;
  department?: string;
  capacity?: number;
}) => request<any>('/academic/labs', { method: 'POST', body: JSON.stringify(data) });
export const apiUpdateLab = (id: string, data: any) =>
  request<any>(`/academic/labs/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const apiDeleteLab = (id: string) =>
  request<any>(`/academic/labs/${id}`, { method: 'DELETE' });
export const apiGetLabSystems = () => request<any[]>('/academic/lab-systems');
export const apiGetStudents = (params?: { department?: string; semester?: number; search?: string }) => {
  const query = new URLSearchParams(params as any).toString();
  return request<any[]>(`/academic/students${query ? `?${query}` : ''}`);
};
export const apiCreateStudent = (data: {
  fullName: string;
  rollNumber: string;
  universityRegNo: string;
  department: string;
  semester: number;
  course?: string;
  email?: string;
}) => request<any>('/academic/students', { method: 'POST', body: JSON.stringify(data) });

export const apiUpdateStudent = (id: string, data: any) =>
  request<any>(`/academic/students/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const apiDeleteStudent = (id: string) =>
  request<any>(`/academic/students/${id}`, { method: 'DELETE' });

export const apiCreateWorkstation = (data: {
  systemId?: string;
  hostname?: string;
  ipAddress?: string;
  macAddress?: string;
  labId?: string;
  labName?: string;
  roomNumber?: string;
  osInfo?: string;
  approvalStatus?: string;
  dataSource?: string;
  status?: string;
}) => request<any>('/academic/workstations', { method: 'POST', body: JSON.stringify(data) });

export const apiUpdateWorkstation = (id: string, data: any) =>
  request<any>(`/academic/workstations/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const apiDeleteWorkstation = (id: string) =>
  request<any>(`/academic/workstations/${id}`, { method: 'DELETE' });

export const apiGetWorkstationDetails = (id: string) =>
  request<any>(`/academic/workstations/${id}/details`);

export const apiApproveWorkstation = (id: string) =>
  request<any>(`/academic/workstations/${id}/approve`, { method: 'POST' });

export const apiRejectWorkstation = (id: string, reason?: string) =>
  request<any>(`/academic/workstations/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });

export const apiDeactivateWorkstation = (id: string, reason?: string) =>
  request<any>(`/academic/workstations/${id}/deactivate`, { method: 'POST', body: JSON.stringify({ reason }) });

export const apiReactivateWorkstation = (id: string) =>
  request<any>(`/academic/workstations/${id}/reactivate`, { method: 'POST' });

export const apiGenerateEnrollmentToken = (id: string, ttlMinutes = 60) =>
  request<any>(`/academic/workstations/${id}/enrollment-token`, {
    method: 'POST',
    body: JSON.stringify({ ttlMinutes })
  });

export const apiRevokeEnrollmentToken = (enrollmentId: string) =>
  request<any>(`/academic/enrollments/${enrollmentId}/revoke`, { method: 'POST' });

export const apiRevokeWorkstation = (id: string, reason?: string) =>
  request<any>(`/academic/workstations/${id}/revoke`, { method: 'POST', body: JSON.stringify({ reason }) });

export const apiGetNetworkInfo = () => request<any>('/academic/network-info');

export const apiGetAcademicAlerts = (dataSource?: string) =>
  request<any[]>(`/academic/alerts${dataSource ? `?dataSource=${encodeURIComponent(dataSource)}` : ''}`);

export const apiAcknowledgeAcademicAlert = (alertId: string, analystNotes?: string, investigationStatus?: string) =>
  request<any>(`/academic/alerts/${alertId}/acknowledge`, {
    method: 'POST',
    body: JSON.stringify({ analystNotes, investigationStatus })
  });

export const apiGetStudentPortal = () => request<any>('/academic/student-portal');

export const apiGetExamSessions = () => request<any[]>('/academic/exam-sessions');
export const apiCreateExamSession = (data: any) =>
  request('/academic/exam-sessions', { method: 'POST', body: JSON.stringify(data) });
export const apiUpdateExamSession = (id: string, data: any) =>
  request(`/academic/exam-sessions/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const apiDeleteExamSession = (id: string) =>
  request(`/academic/exam-sessions/${id}`, { method: 'DELETE' });
export const apiUpdateExamStatus = (id: string, status: string) =>
  request(`/academic/exam-sessions/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const apiGetExamAssignments = (sessionId?: string) =>
  request<any[]>(sessionId ? `/academic/exam-sessions/${sessionId}/assignments` : '/academic/assignments');
export const apiAssignStudent = (data: { examSessionId: string; studentId: string; labSystemId: string }) =>
  request('/academic/assignments', { method: 'POST', body: JSON.stringify(data) });
export const apiRemoveAssignment = (assignmentId: string) =>
  request(`/academic/assignments/${assignmentId}`, { method: 'DELETE' });
export const apiGetAssignmentHistory = (params?: { systemId?: string; studentId?: string }) => {
  const query = new URLSearchParams(params as any).toString();
  return request<any[]>(`/academic/assignment-history${query ? `?${query}` : ''}`);
};

export const apiGetRestrictedDomains = () => request<string[]>('/academic/restricted-domains');
export const apiUpdateRestrictedDomains = (domains: string[]) =>
  request<string[]>('/academic/restricted-domains', { method: 'POST', body: JSON.stringify({ domains }) });
export const apiGetRestrictedWebEvents = () => request<any[]>('/academic/restricted-web-events');

export const apiGetAcademicIncidents = (params?: any) => {
  const query = new URLSearchParams(params).toString();
  return request<any[]>(`/academic/incidents${query ? `?${query}` : ''}`);
};
export const apiGetAcademicIncidentDetails = (id: string) => request<any>(`/academic/incidents/${id}`);
export const apiUpdateAcademicIncidentStatus = (id: string, status: string, notes?: string) =>
  request(`/academic/incidents/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, notes }) });
export const apiEscalateIncident = (data: { incidentId: string; reason?: string; action?: string }) =>
  request<any>('/academic/escalate-incident', { method: 'POST', body: JSON.stringify(data) });

export const apiSendStudentWarning = (data: { systemId: string; message: string; studentName?: string }) =>
  request<any>('/academic/send-warning', { method: 'POST', body: JSON.stringify(data) });
export const apiToggleWorkstationLock = (data: { systemId: string; lock: boolean }) =>
  request<any>('/academic/toggle-lock', { method: 'POST', body: JSON.stringify(data) });
export const apiDismissFlag = (data: { systemId: string }) =>
  request<any>('/academic/dismiss-flag', { method: 'POST', body: JSON.stringify(data) });
export const apiGetViolationReport = () =>
  request<any>('/academic/violation-report');

// 3. BUSINESS GUARDIAN
export const apiGetBusinessOverview = () => request<any>('/business/overview');
export const apiGetBusinessAlerts = () => request<any[]>('/business/alerts');
export const apiRequestITReview = (alertId: string, data?: { notes?: string }) =>
  request<any>(`/business/alerts/${alertId}/request-it-review`, { method: 'POST', body: JSON.stringify(data || {}) });
export const apiGetBusinessSummary = () => request<any>('/business/summary');
export const apiGetExecutiveReport = (type?: string) =>
  request<any>(`/business/report${type ? `?reportType=${type}` : ''}`);

export const apiGetBusinessOnboarding = () => request<any>('/business/onboarding');
export const apiSaveBusinessOnboarding = (data: any) =>
  request<any>('/business/onboarding', { method: 'POST', body: JSON.stringify(data) });

export const apiGetBusinessAssets = (params?: { type?: string; status?: string; search?: string }) => {
  const query = new URLSearchParams(params as any).toString();
  return request<any[]>(`/business/assets${query ? `?${query}` : ''}`);
};
export const apiCreateBusinessAsset = (data: {
  name: string;
  assetType: string;
  ipAddress: string;
  macAddress?: string;
  ownerName?: string;
  location?: string;
  criticality?: string;
  osInfo?: string;
}) => request<any>('/business/assets', { method: 'POST', body: JSON.stringify(data) });

export const apiUpdateBusinessAsset = (id: string, data: any) =>
  request<any>(`/business/assets/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const apiDeleteBusinessAsset = (id: string) =>
  request<any>(`/business/assets/${id}`, { method: 'DELETE' });

export const apiGetBusinessNotificationsPreferences = () =>
  request<any>('/business/notifications/preferences');
export const apiUpdateBusinessNotificationsPreferences = (data: any) =>
  request<any>('/business/notifications/preferences', { method: 'POST', body: JSON.stringify(data) });

// 4. IT SECURITY OPERATIONS CONSOLE
export const apiGetITOverview = () => request<any>('/it-console/overview');
export const apiGetEndpoints = () => request<any[]>('/it-console/endpoints');
export const apiGetNetworkFlows = () => request<any>('/it-console/network-flows');
export const apiGetAuthenticationEvents = () => request<any[]>('/it-console/authentication-events');
export const apiGetProcesses = () => request<any[]>('/it-console/processes');
export const apiGetThreatIntel = () => request<any[]>('/it-console/threat-intel');
export const apiUpdateRiskPriority = (incidentId: string, data: { priority: string; reason: string }) =>
  request<any>(`/it-console/risk-priority/${incidentId}`, { method: 'POST', body: JSON.stringify(data) });
export const apiGetFirewallIntegrations = () => request<any[]>('/it-console/firewall/integrations');
export const apiTestFirewallConnection = (integrationId: string) =>
  request<any>('/it-console/firewall/test-connection', { method: 'POST', body: JSON.stringify({ integrationId }) });
export const apiGetAuditLogs = () => request<any[]>('/it-console/audit-logs');

// 5. INCIDENTS & FORENSICS
export const apiGetIncidents = (params?: any) => {
  const query = new URLSearchParams(params).toString();
  return request<any[]>(`/incidents${query ? `?${query}` : ''}`);
};
export const apiGetIncidentDetails = (id: string) => request<any>(`/incidents/${id}`);
export const apiUpdateIncidentStatus = (id: string, status: string, resolutionNotes?: string) =>
  request(`/incidents/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, resolutionNotes }),
  });
export const apiAcknowledgeAlert = (alertId: string) =>
  request(`/incidents/alerts/${alertId}/acknowledge`, { method: 'POST' });
export const apiAddIncidentNote = (id: string, note: string) =>
  request<any>(`/incidents/${id}/notes`, { method: 'POST', body: JSON.stringify({ note }) });

// 6. CONTROLLED PREVENTION
export const apiExecutePrevention = (data: {
  incidentId?: string;
  actionType: string;
  targetIdentifier: string;
  targetName?: string;
  reason: string;
  confirmed: boolean;
}) => request<any>('/prevention/execute', { method: 'POST', body: JSON.stringify(data) });

export const apiGetPreventionActions = () => request<any[]>('/prevention/actions');

// 7. SIMULATION SCENARIO TRIGGER
export const apiTriggerScenario = (scenario: string) =>
  request<any>('/simulation/trigger', { method: 'POST', body: JSON.stringify({ scenario }) });

export const apiResetSimulation = () =>
  request<any>('/simulation/reset', { method: 'POST' });

// 8. UNIFIED ADMINISTRATION & MULTI-TENANT MANAGEMENT
export const apiGetOrganizations = () => request<any[]>('/admin/organizations');
export const apiCreateOrganization = (data: {
  name: string;
  type: string;
  industry?: string;
  contactEmail?: string;
  adminEmail?: string;
}) => request<any>('/admin/organizations', { method: 'POST', body: JSON.stringify(data) });
export const apiUpdateOrganization = (id: string, data: any) =>
  request<any>(`/admin/organizations/${id}`, { method: 'PUT', body: JSON.stringify(data) });

export const apiGetAdminUsers = () => request<any[]>('/admin/users');
export const apiCreateAdminUser = (data: {
  email: string;
  password: string;
  fullName: string;
  roleName: string;
  organizationId?: string;
}) => request<any>('/admin/users', { method: 'POST', body: JSON.stringify(data) });
export const apiUpdateAdminUser = (id: string, data: any) =>
  request<any>(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) });
export const apiDeleteAdminUser = (id: string) =>
  request<any>(`/admin/users/${id}`, { method: 'DELETE' });

export const apiGetAdminRoles = () => request<any[]>('/admin/roles');
export const apiGetAdminPolicies = () => request<any>('/admin/policies');
export const apiUpdateAdminPolicies = (data: any) =>
  request<any>('/admin/policies', { method: 'POST', body: JSON.stringify(data) });
export const apiGetAdminIntegrations = () => request<any[]>('/admin/integrations');

// 9. CYBERMIND PTDL – PRE-FIREWALL THREAT DETECTION LAYER
export const apiGetPtdlOverview = () => request<any>('/ptdl/overview');
export const apiGetPtdlDetections = (params?: { category?: string; severity?: string; status?: string }) => {
  const query = new URLSearchParams(params as any).toString();
  return request<any[]>(`/ptdl/detections${query ? `?${query}` : ''}`);
};
export const apiGetPtdlDetectionById = (id: string) => request<any>(`/ptdl/detections/${id}`);
export const apiGetPtdlNetworkEvents = (params?: { protocol?: string; limit?: number }) => {
  const query = new URLSearchParams(params as any).toString();
  return request<any[]>(`/ptdl/events${query ? `?${query}` : ''}`);
};
export const apiGetPtdlDnsMonitoring = () => request<any>('/ptdl/dns-monitoring');
export const apiGetPtdlConnections = () => request<any[]>('/ptdl/connections');
export const apiGetPtdlSuspiciousIps = () => request<any[]>('/ptdl/suspicious-ips');
export const apiGetPtdlFirewallIntegrations = () => request<any[]>('/ptdl/firewall-integrations');
export const apiTestPtdlFirewallConnection = (adapterType: string) =>
  request<any>('/ptdl/firewall-integrations/test', { method: 'POST', body: JSON.stringify({ adapterType }) });
export const apiGetPtdlPreventionRequests = () => request<any[]>('/ptdl/prevention-requests');
export const apiProposePtdlPrevention = (data: {
  detectionId?: string;
  targetType: string;
  targetValue: string;
  actionType: string;
  targetFirewall: string;
  reason: string;
}) => request<any>('/ptdl/prevention-requests/propose', { method: 'POST', body: JSON.stringify(data) });
export const apiConfirmPtdlPrevention = (id: string, confirmed: boolean) =>
  request<any>(`/ptdl/prevention-requests/${id}/confirm`, { method: 'POST', body: JSON.stringify({ confirmed }) });
export const apiUpdatePtdlDeploymentSettings = (settings: {
  deploymentMode?: string;
  failPolicy?: string;
  tapInterface?: string;
  inlineIngressInterface?: string;
  inlineEgressInterface?: string;
}) => request<any>('/ptdl/deployment-settings', { method: 'POST', body: JSON.stringify(settings) });
export const apiTriggerPtdlSimulation = (scenario: string) =>
  request<any>('/ptdl/simulation/trigger', { method: 'POST', body: JSON.stringify({ scenario }) });
export const apiGetPtdlAuditHistory = () => request<any[]>('/ptdl/audit-history');


