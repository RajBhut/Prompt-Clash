import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfigProvider, theme } from 'antd'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#0a0a0a',
          colorBgContainer: '#ffffff',
          colorBgLayout: '#f7f7f5',
          colorText: '#09090b',
          colorTextSecondary: '#52525b',
          colorBorder: '#e4e4e7',
          colorBorderSecondary: '#d4d4d8',
          borderRadius: 12,
          fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
          fontSize: 14,
          controlHeight: 40,
          colorLink: '#09090b',
          colorSuccess: '#16a34a',
          colorWarning: '#d97706',
          colorError: '#dc2626',
          colorInfo: '#0284c7',
        },
        components: {
          Button: {
            borderRadius: 12,
            controlHeight: 40,
            controlHeightLG: 48,
            controlHeightSM: 32,
            fontWeight: 600,
            paddingInline: 20,
            paddingInlineLG: 28,
          },
          Card: {
            borderRadiusLG: 16,
            paddingLG: 28,
          },
          Input: {
            borderRadius: 12,
            controlHeight: 42,
            paddingInline: 16,
          },
          Tag: {
            borderRadiusSM: 999,
          },
          Slider: {
            handleSize: 14,
            handleSizeHover: 16,
            railSize: 6,
          },
        },
      }}
    >
      <App />
    </ConfigProvider>
  </StrictMode>,
)
