import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { Suspense } from "react";
import { Apertura } from "@/components/marca/apertura";
import { AvisoSinConexion } from "@/components/aviso-sin-conexion";
import { BarraInferiorBase } from "@/components/navegacion/barra-inferior";
import { BarraSegunSesion } from "@/components/navegacion/barra-segun-sesion";
import { Toaster } from "@/components/ui/sonner";
import { urlSitio } from "@/lib/marca/url-sitio";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  // Con la dirección completa, WhatsApp recibe links absolutos a la tarjeta (opengraph-image).
  metadataBase: new URL(urlSitio()),
  title: "Tu Feria Live",
  description: "Vendé en vivo, sin que nadie te corte",
  applicationName: "Tu Feria Live",
  appleWebApp: { capable: true, title: "Tu Feria Live", statusBarStyle: "black" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#1E0820",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${bricolage.variable} dark`}>
      <body>
        <Apertura />
        <AvisoSinConexion />
        <div className="pb-20">{children}</div>
        <Suspense fallback={<BarraInferiorBase esFeriante={false} ruta={null} />}>
          <BarraSegunSesion />
        </Suspense>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
