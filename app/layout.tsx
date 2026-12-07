import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { VideoLoader } from "@/components/ui/VideoLoader";

export const metadata: Metadata = {
  title: "NexusForge Agency - Internal Team Portal",
  description: "Enterprise project tracking and CMS portal for NexusForge teams.",
};

<<<<<<< HEAD
const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d){document.documentElement.classList.add('dark');document.documentElement.setAttribute('data-theme','dark');}else{document.documentElement.classList.remove('dark');document.documentElement.setAttribute('data-theme','light');}}catch(e){}})();`;
=======
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('nexusforge_theme');
    var dark = saved === 'dark' || (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
})();
`;
>>>>>>> main

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
<<<<<<< HEAD
      <body className="font-sans antialiased bg-[#FAF9FD] dark:bg-[#0D0D0F] text-slate-800 dark:text-neutral-100">
        <ThemeProvider>
          <VideoLoader />
=======
      <body className="font-sans antialiased bg-[#FAF9FD] text-slate-800 dark:bg-carbon-950 dark:text-carbon-100 transition-colors duration-200">
        <VideoLoader />
        <ThemeProvider>
>>>>>>> main
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
