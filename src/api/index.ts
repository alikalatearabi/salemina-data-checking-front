// src/api/index.ts
import axios from 'axios';

const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// ارسال توکن احراز هویت در هدر تمام درخواست‌ها
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // در صورت منقضی شدن توکن، کاربر به صفحه لاگین هدایت شود
            localStorage.removeItem('token');
            localStorage.removeItem('username');
            if (window.location.pathname !== '/datapanel/login') {
                window.location.href = '/datapanel/login';
            }
        }
        return Promise.reject(error);
    }
);

export default apiClient;