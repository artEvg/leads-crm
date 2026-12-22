const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api')

async function request(path, options = {}) {
  const body = options.body

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (body instanceof FormData) {
    delete headers['Content-Type']
  }

  const response = await fetch(`${apiUrl}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'Не удалось выполнить запрос')
  }

  return data
}

export const authApi = {
  register(name, email, password) {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    })
  },

  login(email, password) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },

  getCurrentUser() {
    return request('/auth/me')
  },

  logout() {
    return request('/auth/logout', {
      method: 'POST',
    })
  },
}

export const activityApi = {
  contact(leadId, channel) {
    return request(`/activities/${leadId}/contact`, {
      method: 'POST',
      body: JSON.stringify({ channel }),
    })
  },
}

export const projectApi = {
  list() {
    return request('/projects')
  },

  create(project) {
    return request('/projects', {
      method: 'POST',
      body: JSON.stringify(project),
    })
  },

  remove(projectId) {
    return request(`/projects/${projectId}`, {
      method: 'DELETE',
    })
  },

  clearLeads(projectId) {
    return request(`/leads/project/${projectId}`, {
      method: 'DELETE',
    })
  },
}

export const leadApi = {
  list(projectId, params = {}) {
    const searchParams = new URLSearchParams()

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.set(key, String(value))
      }
    })

    const query = searchParams.toString()
    const path = `/leads/${projectId}${query ? `?${query}` : ''}`

    return request(path)
  },
  updateStatus(leadId, status, comment = '') {
    return request(`/leads/${leadId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, comment }),
    })
  },
}
export const notificationApi = {
  list() {
    return request('/notifications')
  },
  markRead(notificationId) {
    return request(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
    })
  },
  markAllRead() {
    return request('/notifications/read-all', {
      method: 'POST',
    })
  },
  clearAll() {
    return request('/notifications', {
      method: 'DELETE',
    })
  },
}

export const industryApi = {
  list() {
    return request('/industries')
  },

  create(name) {
    return request('/industries', {
      method: 'POST',
      body: JSON.stringify({ name }),
    })
  },

  seedDefaults() {
    return request('/industries/seed-defaults', {
      method: 'POST',
    })
  },

  remove(industryId) {
    return request(`/industries/${industryId}`, {
      method: 'DELETE',
    })
  },
}

function buildFileForm(file) {
  const formData = new FormData()
  formData.append('file', file)
  return formData
}

export const importApi = {
  upload(projectId, file) {
    return request(`/imports/${projectId}`, {
      method: 'POST',
      body: buildFileForm(file),
    })
  },

  preview(projectId, file) {
    return request(`/imports/${projectId}/preview`, {
      method: 'POST',
      body: buildFileForm(file),
    })
  },
}

export const templateApi = {
  list(projectId) {
    return request(`/templates?projectId=${projectId}`)
  },

  create(projectId, name, content) {
    return request('/templates', {
      method: 'POST',
      body: JSON.stringify({ projectId, name, content }),
    })
  },

  delete(templateId) {
    return request(`/templates/${templateId}`, {
      method: 'DELETE',
    })
  },
}

export const settingApi = {
  get() {
    return request('/settings')
  },

  update({ site, category, senderName }) {
    return request('/settings', {
      method: 'PUT',
      body: JSON.stringify({ site, category, senderName }),
    })
  },
}
