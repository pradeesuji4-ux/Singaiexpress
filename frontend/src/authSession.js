import axios from 'axios'

const AUTH_STORAGE_KEY = 'userInfo'

let refreshPromise = null

const readUserInfo = () => {
    try {
        const raw = localStorage.getItem(AUTH_STORAGE_KEY)
        return raw ? JSON.parse(raw) : null
    } catch (error) {
        return null
    }
}

const saveUserInfo = (userInfo) => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userInfo))
}

const clearUserInfo = () => {
    localStorage.removeItem(AUTH_STORAGE_KEY)
}

// Always use the latest access token, including tokens refreshed
// while another component still holds an older Redux userInfo object.
axios.interceptors.request.use(
    (config) => {
        const userInfo = readUserInfo()
        const accessToken = userInfo?.token || userInfo?.access

        if (accessToken) {
            config.headers = config.headers || {}
            config.headers.Authorization = `Bearer ${accessToken}`
        }

        return config
    },
    (error) => Promise.reject(error)
)

const refreshAccessToken = async () => {
    if (refreshPromise) {
        return refreshPromise
    }

    refreshPromise = (async () => {
        const userInfo = readUserInfo()
        const refreshToken = userInfo?.refresh

        if (!refreshToken) {
            throw new Error('No refresh token available.')
        }

        // Use a plain request. The refresh endpoint must not recursively
        // invoke this response interceptor.
        const response = await axios.post(
            '/account/token/refresh/',
            { refresh: refreshToken },
            {
                headers: { 'Content-Type': 'application/json' },
                _skipAuthRefresh: true
            }
        )

        const access = response.data?.access
        const refresh = response.data?.refresh || refreshToken

        if (!access) {
            throw new Error('Refresh response did not contain an access token.')
        }

        const latestUserInfo = readUserInfo()

        if (!latestUserInfo) {
            throw new Error('Login session no longer exists.')
        }

        const updatedUserInfo = {
            ...latestUserInfo,
            token: access,
            access,
            refresh
        }

        saveUserInfo(updatedUserInfo)

        return access
    })()

    try {
        return await refreshPromise
    } finally {
        refreshPromise = null
    }
}

axios.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config
        const status = error.response?.status

        if (
            status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            originalRequest._skipAuthRefresh
        ) {
            return Promise.reject(error)
        }

        const url = originalRequest.url || ''

        // Never attempt to refresh login, registration, logout,
        // password reset, or refresh requests.
        const excludedPaths = [
            '/account/login/',
            '/account/google-login/',
            '/account/register/',
            '/account/token/refresh/',
            '/account/logout/',
            '/account/password-reset/',
            '/account/password-reset-verify/',
            '/account/password-reset-confirm/'
        ]

        if (excludedPaths.some((path) => url.includes(path))) {
            return Promise.reject(error)
        }

        const userInfo = readUserInfo()

        if (!userInfo?.refresh) {
            return Promise.reject(error)
        }

        originalRequest._retry = true

        try {
            const access = await refreshAccessToken()

            originalRequest.headers = originalRequest.headers || {}
            originalRequest.headers.Authorization = `Bearer ${access}`

            return axios(originalRequest)
        } catch (refreshError) {
            const refreshStatus = refreshError.response?.status

            // Clear the session only when the server confirms that
            // the refresh credential is invalid or expired.
            // Preserve it on temporary network/server failures.
            if (refreshStatus === 400 || refreshStatus === 401) {
                clearUserInfo()
                window.dispatchEvent(new Event('shopverse:auth-expired'))
            }

            return Promise.reject(refreshError)
        }
    }
)
