import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'STB 智慧管家',
  description: '交易自动化平台 - 开仓即风控',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
